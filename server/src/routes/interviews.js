import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { calculateInterviewTotal } from '../utils/score.js'
import { generateInterviewReference, generateInterviewComment } from '../utils/ai.js'
import { logOperation } from './logs.js'

const router = Router()

// 解码文件名，处理 URL 编码
function decodeFileName(fileName) {
  if (!fileName) return '未命名文件'
  try {
    return decodeURIComponent(fileName)
  } catch {
    return fileName
  }
}

router.get('/eligible-students', authenticate, requireRole('teacher', 'interviewer', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`SELECT DISTINCT ON (u.id, j.id)
        u.id, u.username, u.real_name,
        r.id as resume_id, r.file_path as resume_file_path, r.file_name as resume_file_name, r.adjusted_score as resume_score,
        j.id as job_id, j.title as job_title, j.company as job_company, j.category as job_category, j.location as job_location, j.requirements as job_requirements,
        a.id as application_id, a.interview_teacher_id, a.interview_time, a.interview_location,
        (SELECT COUNT(*) FROM interviews i WHERE i.student_id = u.id AND i.job_id = j.id) as interview_count
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      WHERE a.final_status = '已通过' AND a.interview_enabled = 1
      ORDER BY u.id, j.id`).all()
    // 解码文件名
    const decodedRows = rows.map(row => ({
      ...row,
      resume_file_name: decodeFileName(row.resume_file_name)
    }))
    res.json(decodedRows)
  } catch (err) { next(err) }
})

router.post('/ai-reference', authenticate, requireRole('teacher', 'interviewer', 'admin'), async (req, res, next) => {
  try {
    const { student_id } = req.body
    const resume = await db.prepare("SELECT * FROM resumes WHERE student_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(student_id)
    const app = await db.prepare(`SELECT a.*, j.title, j.company, j.requirements FROM applications a
      JOIN jobs j ON a.job_id = j.id WHERE a.student_id = $1 AND a.final_status = '已通过' ORDER BY a.created_at DESC LIMIT 1`).get(student_id)
    if (!resume || !app) return res.status(400).json({ code: 400, message: '无有效简历或投递记录' })
    const reference = await generateInterviewReference(resume.parsed_text, app)

    // 记录日志
    const student = await db.prepare('SELECT username, real_name FROM users WHERE id = $1').get(student_id)
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: 'AI生成面试参考',
      targetType: 'student',
      targetId: parseInt(student_id),
      targetName: student?.real_name || student?.username || `学生ID:${student_id}`,
      details: { student_id, job_title: app?.title, company: app?.company },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ reference })
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('teacher', 'interviewer', 'admin'), async (req, res, next) => {
  try {
    const { student_id, job_id, expression_score, knowledge_score, adaptability_score, professionalism_score, comment } = req.body
    const total = calculateInterviewTotal({ expression_score, knowledge_score, adaptability_score, professionalism_score })
    const result = await db.prepare(`INSERT INTO interviews
      (student_id, teacher_id, job_id, expression_score, knowledge_score, adaptability_score, professionalism_score, total_score, comment)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`).run(
      student_id, req.user.id, job_id || null, expression_score, knowledge_score, adaptability_score, professionalism_score, total, comment || ''
    )

    // 记录面试评分日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '面试评分',
      targetType: 'interview',
      targetId: result.lastInsertRowid,
      targetName: `学生ID:${student_id}`,
      details: {
        student_id,
        job_id,
        expression_score,
        knowledge_score,
        adaptability_score,
        professionalism_score,
        total_score: total
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    recalculateFinalScore(student_id).catch(err => console.error('Recalculate final score error:', err))
    res.status(201).json({ id: result.lastInsertRowid, total_score: total })
  } catch (err) { next(err) }
})

router.post('/ai-comment', authenticate, requireRole('teacher', 'interviewer', 'admin'), async (req, res, next) => {
  try {
    const { expression_score, knowledge_score, adaptability_score, professionalism_score } = req.body
    const comment = await generateInterviewComment({
      expression_score: expression_score || 0,
      knowledge_score: knowledge_score || 0,
      adaptability_score: adaptability_score || 0,
      professionalism_score: professionalism_score || 0
    })

    // 如果返回的是错误提示，作为400错误返回
    if (comment === 'AI not configured') {
      return res.status(400).json({ code: 400, message: 'AI未配置，请在系统设置中配置AI服务' })
    }
    if (comment.startsWith('AI评语生成失败')) {
      console.error('AI评语生成失败:', comment)
      return res.status(400).json({ code: 400, message: comment })
    }

    // 记录日志
    const totalScore = (expression_score || 0) + (knowledge_score || 0) + (adaptability_score || 0) + (professionalism_score || 0)
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: 'AI生成面试评语',
      targetType: 'interview',
      targetId: 0,
      targetName: '面试评分',
      details: {
        expression_score: expression_score || 0,
        knowledge_score: knowledge_score || 0,
        adaptability_score: adaptability_score || 0,
        professionalism_score: professionalism_score || 0,
        total_score: totalScore
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ comment })
  } catch (err) {
    console.error('AI评语接口错误:', err)
    next(err)
  }
})

router.get('/student/:id', authenticate, requireRole('teacher', 'interviewer', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare('SELECT * FROM interviews WHERE student_id = $1 ORDER BY created_at DESC').all(req.params.id)
    const avg = await db.prepare('SELECT AVG(total_score) as avg FROM interviews WHERE student_id = $1').get(req.params.id)
    res.json({ rows, average: avg.avg || 0 })
  } catch (err) { next(err) }
})

// ==================== 面试分配 API ====================

// 获取所有分配记录（管理员）
router.get('/allocations', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { status } = req.query // 'allocated', 'unallocated', 'all'
    
    let whereClause = "WHERE a.final_status = '已通过' AND a.interview_enabled = 1"
    if (status === 'allocated') {
      whereClause += ' AND a.interview_teacher_id IS NOT NULL'
    } else if (status === 'unallocated') {
      whereClause += ' AND a.interview_teacher_id IS NULL'
    }

    const rows = await db.prepare(`
      SELECT 
        a.id as application_id,
        a.student_id,
        a.job_id,
        a.interview_teacher_id,
        a.ai_match_score,
        a.ai_suggestion,
        a.interview_time,
        a.interview_location,
        u.id as id,
        u.username,
        u.real_name,
        j.title as job_title,
        j.company as job_company,
        j.category as job_category,
        j.location as job_location,
        j.requirements as job_requirements,
        t.real_name as interview_teacher_name,
        r.id as resume_id,
        r.file_path as resume_file_path,
        r.file_name as resume_file_name,
        r.adjusted_score as resume_score,
        r.object_name as resume_object_name,
        (SELECT MAX(total_score) FROM interviews i WHERE i.student_id = a.student_id) as interview_best_score,
        (SELECT COUNT(*) FROM interviews i WHERE i.student_id = a.student_id AND i.job_id = j.id) as interview_count
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN users t ON a.interview_teacher_id = t.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      ${whereClause}
      ORDER BY a.interview_teacher_id NULLS FIRST, a.created_at DESC
    `).all()

    const decodedRows = rows.map(row => ({
      ...row,
      resume_file_name: decodeFileName(row.resume_file_name)
    }))

    res.json(decodedRows)
  } catch (err) { next(err) }
})

// 学生查看自己的面试分配状态
router.get('/my-interview', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`
      SELECT 
        a.id,
        a.job_id,
        a.interview_teacher_id,
        a.final_status,
        a.ai_match_score,
        a.interview_time,
        a.interview_location,
        u.real_name as student_name,
        j.title as job_title,
        j.company as job_company,
        t.real_name as interviewer_name,
        CASE WHEN t.role = 'interviewer' THEN 'interviewer' ELSE 'teacher' END as interviewer_role,
        (SELECT MAX(total_score) FROM interviews i WHERE i.student_id = a.student_id) as interview_best_score
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN users t ON a.interview_teacher_id = t.id
      WHERE a.student_id = $1 AND a.final_status = '已通过'
      ORDER BY a.created_at DESC
    `).all(req.user.id)

    res.json(rows)
  } catch (err) { next(err) }
})

// 获取分配给我的学生（教师/面试官）
router.get('/my-allocations', authenticate, requireRole('teacher', 'interviewer', 'admin'), async (req, res, next) => {
  try {
    console.log('[/my-allocations] user:', req.user)
    
    // 如果是管理员，返回所有已分配的学生
    if (req.user.role === 'admin') {
      const rows = await db.prepare(`
        SELECT 
          a.id as application_id,
          a.student_id,
          a.job_id,
          a.interview_teacher_id,
          a.ai_match_score,
          a.interview_time,
          a.interview_location,
          u.id as id,
          u.username,
          u.real_name,
          j.title as job_title,
          j.company as job_company,
          j.category as job_category,
          j.location as job_location,
          j.requirements as job_requirements,
          t.real_name as interview_teacher_name,
          r.id as resume_id,
          r.file_path as resume_file_path,
          r.file_name as resume_file_name,
          r.adjusted_score as resume_score,
          r.object_name as resume_object_name,
          (SELECT MAX(total_score) FROM interviews i WHERE i.student_id = a.student_id) as interview_best_score,
          (SELECT COUNT(*) FROM interviews i WHERE i.student_id = a.student_id AND i.job_id = j.id) as interview_count
        FROM applications a
        JOIN users u ON a.student_id = u.id
        JOIN jobs j ON a.job_id = j.id
        LEFT JOIN users t ON a.interview_teacher_id = t.id
        LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
        WHERE a.final_status = '已通过' AND a.interview_teacher_id IS NOT NULL
        ORDER BY a.created_at DESC
      `).all()

      const decodedRows = rows.map(row => ({
        ...row,
        resume_file_name: decodeFileName(row.resume_file_name)
      }))

      return res.json(decodedRows)
    }

    // 教师/面试官：只返回分配给自己的学生
    console.log('[/my-allocations] user.id:', req.user.id, 'user.role:', req.user.role)
    
    // 先检查该用户是否有被分配的记录
    const checkAllocations = await db.prepare(`
      SELECT a.id, a.interview_teacher_id, a.final_status, u.real_name
      FROM applications a
      JOIN users u ON a.student_id = u.id
      WHERE a.interview_teacher_id = $1
    `).all(req.user.id)
    console.log('[/my-allocations] check allocations for user', req.user.id, ':', checkAllocations)
    
    const rows = await db.prepare(`
      SELECT 
        a.id as application_id,
        a.student_id,
        a.job_id,
        a.interview_teacher_id,
        a.ai_match_score,
        a.interview_time,
        a.interview_location,
        u.id as id,
        u.username,
        u.real_name,
        j.title as job_title,
        j.company as job_company,
        j.category as job_category,
        j.location as job_location,
        j.requirements as job_requirements,
        t.real_name as interview_teacher_name,
        r.id as resume_id,
        r.file_path as resume_file_path,
        r.file_name as resume_file_name,
        r.adjusted_score as resume_score,
        r.object_name as resume_object_name,
        (SELECT MAX(total_score) FROM interviews i WHERE i.student_id = a.student_id) as interview_best_score,
        (SELECT COUNT(*) FROM interviews i WHERE i.student_id = a.student_id AND i.job_id = j.id) as interview_count
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN users t ON a.interview_teacher_id = t.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      WHERE a.final_status = '已通过' AND a.interview_teacher_id = $1
      ORDER BY a.created_at DESC
    `).all(req.user.id)

    const decodedRows = rows.map(row => ({
      ...row,
      resume_file_name: decodeFileName(row.resume_file_name)
    }))

    console.log('[/my-allocations] teacher/interviewer: rows count:', decodedRows.length)
    res.json(decodedRows)
  } catch (err) { next(err) }
})

// 获取待分配学生列表（管理员）
router.get('/unallocated', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`
      SELECT 
        a.id,
        a.student_id,
        a.job_id,
        a.ai_match_score,
        a.ai_suggestion,
        u.real_name as student_name,
        j.title as job_title,
        j.company as job_company,
        j.requirements as job_requirements,
        r.id as resume_id,
        r.file_path as resume_file_path,
        r.file_name as resume_file_name,
        r.adjusted_score as resume_score
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      WHERE a.final_status = '已通过' AND a.interview_teacher_id IS NULL
      ORDER BY a.ai_match_score DESC NULLS LAST, a.created_at DESC
    `).all()

    const decodedRows = rows.map(row => ({
      ...row,
      resume_file_name: decodeFileName(row.resume_file_name)
    }))

    res.json(decodedRows)
  } catch (err) { next(err) }
})

// 分配面试教师
router.post('/allocations', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { application_id, teacher_id, interview_time, interview_location } = req.body
    console.log('[/allocations POST] application_id:', application_id, 'teacher_id:', teacher_id, 'interview_time:', interview_time, 'interview_location:', interview_location)
    
    if (!application_id || !teacher_id) {
      return res.status(400).json({ code: 400, message: '缺少必要参数' })
    }

    // 验证投递记录存在且状态为已通过
    const app = await db.prepare("SELECT * FROM applications WHERE id = $1 AND final_status = '已通过'").get(application_id)
    if (!app) {
      return res.status(404).json({ code: 404, message: '投递记录不存在或未通过复核' })
    }

    // 验证教师/面试官存在
    const teacher = await db.prepare("SELECT * FROM users WHERE id = $1 AND role IN ('teacher', 'interviewer')").get(teacher_id)
    if (!teacher) {
      return res.status(404).json({ code: 404, message: '教师/面试官不存在' })
    }

    // 更新分配（包含面试时间和地点）
    await db.prepare('UPDATE applications SET interview_teacher_id = $1, interview_time = $2, interview_location = $3 WHERE id = $4').run(
      teacher_id, interview_time || null, interview_location || null, application_id
    )

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '分配面试教师',
      targetType: 'application',
      targetId: parseInt(application_id),
      targetName: `学生ID:${app.student_id}`,
      details: { application_id: app.id, teacher_id, teacher_name: teacher.real_name, interview_time, interview_location },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '分配成功' })
  } catch (err) { next(err) }
})

// 批量分配面试教师
router.post('/allocations/batch', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { allocations } = req.body // [{ application_id, teacher_id, interview_time, interview_location }, ...]
    
    if (!Array.isArray(allocations) || allocations.length === 0) {
      return res.status(400).json({ code: 400, message: '缺少分配数据' })
    }

    // 获取所有教师/面试官信息
    const teachers = await db.prepare("SELECT id, real_name FROM users WHERE role IN ('teacher', 'interviewer')").all()
    const teacherMap = {}
    teachers.forEach(t => { teacherMap[t.id] = t.real_name })

    let successCount = 0
    const successResults = []
    const failResults = []

    for (const item of allocations) {
      const { application_id, teacher_id, interview_time, interview_location } = item
      
      // 验证投递记录
      const app = await db.prepare("SELECT * FROM applications WHERE id = $1 AND final_status = '已通过'").get(application_id)
      if (!app) {
        failResults.push({ application_id, reason: '投递记录不存在或未通过复核' })
        continue
      }

      // 验证教师
      if (!teacherMap[teacher_id]) {
        failResults.push({ application_id, reason: '面试官不存在' })
        continue
      }

      await db.prepare('UPDATE applications SET interview_teacher_id = $1, interview_time = $2, interview_location = $3 WHERE id = $4').run(
        teacher_id, interview_time || null, interview_location || null, application_id
      )
      
      successResults.push({ application_id, teacher_id, teacher_name: teacherMap[teacher_id], interview_time, interview_location, wasReassigned: !!app.interview_teacher_id })
      successCount++
    }

    // 记录日志
    if (successCount > 0) {
      await logOperation({
        userId: req.user.id,
        username: req.user.username,
        role: req.user.role,
        action: '批量分配面试教师',
        targetType: 'application',
        targetId: 0,
        targetName: '批量分配',
        details: { allocations: successResults, reassigned: successResults.filter(r => r.wasReassigned).length },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      })
    }

    const message = failResults.length > 0 
      ? `成功分配 ${successCount} 条，失败 ${failResults.length} 条` 
      : `成功分配 ${successCount} 条`
    res.json({ message, successCount, failCount: failResults.length, results: successResults, fails: failResults })
  } catch (err) { next(err) }
})

// 修改分配（换教师、修改面试时间/地点）
router.put('/allocations/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { teacher_id, interview_time, interview_location } = req.body
    const applicationId = req.params.id

    // 验证投递记录
    const app = await db.prepare("SELECT * FROM applications WHERE id = $1 AND final_status = '已通过'").get(applicationId)
    if (!app) {
      return res.status(404).json({ code: 404, message: '投递记录不存在或未通过复核' })
    }

    // 如果是移除分配
    if (teacher_id === null) {
      await db.prepare('UPDATE applications SET interview_teacher_id = NULL, interview_time = NULL, interview_location = NULL WHERE id = $1').run(applicationId)
      
      await logOperation({
        userId: req.user.id,
        username: req.user.username,
        role: req.user.role,
        action: '移除面试分配',
        targetType: 'application',
        targetId: parseInt(applicationId),
        targetName: `学生ID:${app.student_id}`,
        details: { application_id: app.id, previous_teacher_id: app.interview_teacher_id },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      })

      return res.json({ message: '已移除分配' })
    }

    // 验证教师/面试官（支持 teacher 和 interviewer 两种角色）
    const teacher = await db.prepare("SELECT * FROM users WHERE id = $1 AND role IN ('teacher', 'interviewer')").get(teacher_id)
    if (!teacher) {
      return res.status(404).json({ code: 404, message: '教师/面试官不存在' })
    }

    // 更新分配（包含面试时间和地点）
    await db.prepare('UPDATE applications SET interview_teacher_id = $1, interview_time = $2, interview_location = $3 WHERE id = $4').run(
      teacher_id, interview_time || null, interview_location || null, applicationId
    )

    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '修改面试分配',
      targetType: 'application',
      targetId: parseInt(applicationId),
      targetName: `学生ID:${app.student_id}`,
      details: { 
        application_id: app.id, 
        previous_teacher_id: app.interview_teacher_id,
        new_teacher_id: teacher_id,
        new_teacher_name: teacher.real_name,
        interview_time,
        interview_location
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '修改成功' })
  } catch (err) { next(err) }
})

// 取消分配
router.delete('/allocations/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const applicationId = req.params.id

    const app = await db.prepare("SELECT * FROM applications WHERE id = $1 AND final_status = '已通过'").get(applicationId)
    if (!app) {
      return res.status(404).json({ code: 404, message: '投递记录不存在' })
    }

    if (!app.interview_teacher_id) {
      return res.status(400).json({ code: 400, message: '该记录未被分配' })
    }

    // 取消分配时清除面试官、时间、地点
    await db.prepare('UPDATE applications SET interview_teacher_id = NULL, interview_time = NULL, interview_location = NULL WHERE id = $1').run(applicationId)

    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '取消面试分配',
      targetType: 'application',
      targetId: parseInt(applicationId),
      targetName: `学生ID:${app.student_id}`,
      details: { application_id: app.id, previous_teacher_id: app.interview_teacher_id },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '已取消分配' })
  } catch (err) { next(err) }
})

async function recalculateFinalScore(studentId) {
  try {
    const resume = await db.prepare("SELECT adjusted_score FROM resumes WHERE student_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(studentId)
    const interviewMax = await db.prepare('SELECT MAX(total_score) as max FROM interviews WHERE student_id = $1').get(studentId)
    const resumeScore = resume ? resume.adjusted_score : 0
    const interviewWeightedMax = interviewMax ? (interviewMax.max || 0) : 0
    const interviewRawMax = interviewWeightedMax / 0.7
    const final = parseFloat((resumeScore * 0.3 + interviewRawMax * 0.7).toFixed(2))

    const interviewRawMaxRounded = parseFloat(interviewRawMax.toFixed(2))

    // Upsert final_scores
    const existing = await db.prepare('SELECT id FROM final_scores WHERE student_id = $1').get(studentId)
    if (existing) {
      await db.prepare(`UPDATE final_scores SET resume_score = $1, interview_avg_score = $2, final_score = $3, ai_feedback = $4, generated_at = NOW() WHERE student_id = $5`).run(
        resumeScore, interviewRawMaxRounded, final, '', studentId
      )
    } else {
      await db.prepare(`INSERT INTO final_scores (student_id, resume_score, interview_avg_score, final_score, ai_feedback) VALUES ($1, $2, $3, $4, $5)`).run(
        studentId, resumeScore, interviewRawMaxRounded, final, ''
      )
    }

    const { generateFinalFeedback } = await import('../utils/ai.js')
    const apps = await db.prepare(`SELECT j.title FROM applications a JOIN jobs j ON a.job_id = j.id WHERE a.student_id = $1 AND a.final_status = '已通过'`).all(studentId)
    const jobTitles = apps.map(a => a.title)
    const latestInterview = await db.prepare('SELECT * FROM interviews WHERE student_id = $1 ORDER BY created_at DESC LIMIT 1').get(studentId)

    const aiFeedback = await Promise.race([
      generateFinalFeedback(resumeScore, latestInterview, jobTitles),
      new Promise((_, reject) => setTimeout(() => reject(new Error('AI timeout')), 5000))
    ]).catch(() => '')

    if (aiFeedback) {
      await db.prepare('UPDATE final_scores SET ai_feedback = $1 WHERE student_id = $2').run(aiFeedback, studentId)
    }
  } catch (err) {
    console.error('Recalculate final score error:', err)
  }
}

// ==================== 面试官专属API ====================

// 面试官查看自己评分过的学生成绩
router.get('/my-scores', authenticate, requireRole('interviewer', 'admin'), async (req, res, next) => {
  try {
    // 如果是管理员，返回所有面试记录
    if (req.user.role === 'admin') {
      const rows = await db.prepare(`
        SELECT 
          i.id,
          i.student_id,
          i.job_id,
          i.expression_score,
          i.knowledge_score,
          i.adaptability_score,
          i.professionalism_score,
          i.total_score,
          i.comment,
          i.created_at,
          u.real_name as student_name,
          j.title as job_title,
          j.company as job_company,
          t.real_name as interviewer_name
        FROM interviews i
        JOIN users u ON i.student_id = u.id
        LEFT JOIN jobs j ON i.job_id = j.id
        LEFT JOIN users t ON i.teacher_id = t.id
        ORDER BY i.created_at DESC
      `).all()
      return res.json(rows)
    }

    // 面试官：只返回自己评分的记录
    const rows = await db.prepare(`
      SELECT 
        i.id,
        i.student_id,
        i.job_id,
        i.expression_score,
        i.knowledge_score,
        i.adaptability_score,
        i.professionalism_score,
        i.total_score,
        i.comment,
        i.created_at,
        u.real_name as student_name,
        j.title as job_title,
        j.company as job_company,
        t.real_name as interviewer_name
      FROM interviews i
      JOIN users u ON i.student_id = u.id
      LEFT JOIN jobs j ON i.job_id = j.id
      LEFT JOIN users t ON i.teacher_id = t.id
      WHERE i.teacher_id = $1
      ORDER BY i.created_at DESC
    `).all(req.user.id)
    res.json(rows)
  } catch (err) { next(err) }
})

// ==================== 面试地点配置 API ====================

// 获取所有面试地点
router.get('/locations', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare('SELECT * FROM interview_locations ORDER BY id').all()
    res.json(rows)
  } catch (err) { next(err) }
})

// 添加面试地点
router.post('/locations', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { name } = req.body
    if (!name || !name.trim()) {
      return res.status(400).json({ code: 400, message: '地点名称不能为空' })
    }

    // 检查是否已存在
    const existing = await db.prepare('SELECT * FROM interview_locations WHERE name = $1').get(name.trim())
    if (existing) {
      return res.status(400).json({ code: 400, message: '该地点已存在' })
    }

    const result = await db.prepare('INSERT INTO interview_locations (name) VALUES ($1) RETURNING id').run(name.trim())
    
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '添加面试地点',
      targetType: 'interview_location',
      targetId: result.lastInsertRowid,
      targetName: name.trim(),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.status(201).json({ id: result.lastInsertRowid, name: name.trim() })
  } catch (err) { next(err) }
})

// 删除面试地点
router.delete('/locations/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { id } = req.params
    const location = await db.prepare('SELECT * FROM interview_locations WHERE id = $1').get(id)
    if (!location) {
      return res.status(404).json({ code: 404, message: '地点不存在' })
    }

    await db.prepare('DELETE FROM interview_locations WHERE id = $1').run(id)
    
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除面试地点',
      targetType: 'interview_location',
      targetId: parseInt(id),
      targetName: location.name,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '删除成功' })
  } catch (err) { next(err) }
})

export default router
