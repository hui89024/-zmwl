import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { logOperation } from './logs.js'
import { evaluateJobMatch } from '../utils/ai.js'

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

const COUNTABLE_STATUSES = ["'待审核'", "'建议通过'", "'建议不通过'", "'已通过'"]

async function getActiveApplicationCount(studentId) {
  const row = await db.prepare(`SELECT COUNT(*) as count FROM applications WHERE student_id = $1 AND final_status IN (${COUNTABLE_STATUSES.join(',')})`).get(studentId)
  return row.count
}

async function getJobApplicationCount(jobId) {
  const row = await db.prepare(`SELECT COUNT(*) as count FROM applications WHERE job_id = $1 AND final_status IN (${COUNTABLE_STATUSES.join(',')})`).get(jobId)
  return row.count
}

router.get('/', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`SELECT a.*, j.title as job_title, j.company as job_company, r.file_name as resume_name,
      a.ai_match_score, a.ai_suggestion
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN resumes r ON a.resume_id = r.id
      WHERE a.student_id = $1 ORDER BY a.created_at DESC`).all(req.user.id)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const { job_id, resume_id } = req.body
    if (await getActiveApplicationCount(req.user.id) >= 5) {
      return res.status(400).json({ code: 400, message: '同学！简历投递上限，每人最多投递5次' })
    }
    const resume = await db.prepare("SELECT * FROM resumes WHERE id = $1 AND student_id = $2 AND status = 'active'").get(resume_id, req.user.id)
    if (!resume) return res.status(400).json({ code: 400, message: '简历无效' })
    const job = await db.prepare('SELECT * FROM jobs WHERE id = $1').get(job_id)
    if (!job) return res.status(404).json({ code: 404, message: '岗位不存在' })
    // 检查是否已投递过该岗位（除未通过外，不能重复投递）
    const existingApp = await db.prepare(
      "SELECT final_status FROM applications WHERE student_id = $1 AND job_id = $2 AND final_status != '未通过' AND final_status != '已撤回'"
    ).get(req.user.id, job_id)
    if (existingApp) {
      return res.status(400).json({ code: 400, message: '您已投递过该岗位，请等待审核结果或选择其他岗位' })
    }
    // 检查岗位投递人数是否已满
    const jobAppCount = await getJobApplicationCount(job_id)
    if (jobAppCount >= job.headcount) {
      return res.status(400).json({ code: 400, message: '该岗位投递已满，请投递其他岗位！' })
    }

    // 获取岗位信息用于日志
    const jobInfo = await db.prepare('SELECT title, company FROM jobs WHERE id = $1').get(job_id)

    // 插入记录
    const result = await db.prepare('INSERT INTO applications (student_id, job_id, resume_id, final_status) VALUES ($1, $2, $3, $4) RETURNING id').run(
      req.user.id, job_id, resume_id, '待审核'
    )
    const applicationId = result.lastInsertRowid

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '投递岗位',
      targetType: 'application',
      targetId: parseInt(applicationId),
      targetName: `${jobInfo?.company || ''} - ${jobInfo?.title || ''}`,
      details: { job_id, resume_id, job_title: jobInfo?.title, company: jobInfo?.company },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    // 立即返回成功响应
    res.status(201).json({ id: applicationId, status: '待审核', message: '投递成功，正在分析...' })

    // 异步调用 AI 分析匹配度（不阻塞响应）
    ;(async () => {
      try {
        // 获取简历和岗位信息
        const resume = await db.prepare('SELECT parsed_text FROM resumes WHERE id = $1').get(resume_id)
        const jobInfo = await db.prepare('SELECT title, company, description, requirements FROM jobs WHERE id = $1').get(job_id)

        if (resume?.parsed_text && jobInfo) {
          // 调用 AI 评估匹配度
          const aiResult = await evaluateJobMatch(resume.parsed_text, jobInfo)

          // 确定建议状态
          let suggestedStatus = '待审核'
          if (aiResult.pass_recommendation !== undefined) {
            suggestedStatus = aiResult.pass_recommendation ? '建议通过' : '建议不通过'
          }

          // 更新投递记录的 AI 分析结果
          await db.prepare(
            'UPDATE applications SET ai_match_score = $1, ai_suggestion = $2, final_status = $3 WHERE id = $4'
          ).run(aiResult.match_score, aiResult.suggestion, suggestedStatus, applicationId)

          console.log(`Application ${applicationId}: AI match score = ${aiResult.match_score}, suggestion = ${suggestedStatus}`)
        }
      } catch (err) {
        console.error(`Application ${applicationId}: AI analysis failed:`, err.message)
      }
    })()
  } catch (err) { next(err) }
})

router.post('/:id/withdraw', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const appRecord = await db.prepare('SELECT a.*, j.title as job_title, j.company as job_company FROM applications a JOIN jobs j ON a.job_id = j.id WHERE a.id = $1 AND a.student_id = $2').get(req.params.id, req.user.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: 'Not found' })
    if (!['待审核', '建议通过', '建议不通过'].includes(appRecord.final_status)) {
      return res.status(400).json({ code: 400, message: '当前状态不可撤销' })
    }
    await db.prepare("UPDATE applications SET final_status = '已撤回' WHERE id = $1").run(req.params.id)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '撤回投递',
      targetType: 'application',
      targetId: parseInt(req.params.id),
      targetName: `${appRecord.job_company} - ${appRecord.job_title}`,
      details: { application_id: req.params.id, job_title: appRecord.job_title, company: appRecord.job_company },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: 'Withdrawn' })
  } catch (err) { next(err) }
})

router.get('/review', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`SELECT a.*, u.real_name as student_name, j.title as job_title, j.company as job_company, j.requirements as job_requirements, r.id as resume_id, r.file_name as resume_file_name, r.file_path as resume_file_path, r.object_name as resume_object_name, r.parsed_text as resume_content, r.adjusted_score as resume_score, r.ai_suggestion as resume_ai_suggestion
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      JOIN resumes r ON a.resume_id = r.id
      WHERE a.final_status IN ('待审核','建议通过','建议不通过','已通过') ORDER BY a.created_at DESC`).all()
    // 解码文件名
    const decodedRows = rows.map(row => ({
      ...row,
      resume_file_name: decodeFileName(row.resume_file_name),
      // 优先使用投递记录中的 AI 分析结果，否则使用简历表的 AI 建议
      ai_match_score: row.ai_match_score,
      ai_suggestion: row.ai_suggestion || row.resume_ai_suggestion
    }))
    res.json(decodedRows)
  } catch (err) { next(err) }
})

router.post('/:id/review', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { action } = req.body
    const appRecord = await db.prepare('SELECT * FROM applications WHERE id = $1').get(req.params.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: 'Not found' })
    if (!['待审核', '建议通过', '建议不通过'].includes(appRecord.final_status)) {
      return res.status(400).json({ code: 400, message: '当前状态不可复核' })
    }
    const nextStatus = action === 'pass' ? '已通过' : '未通过'
    // 通过时设置 interview_enabled = false（未进入面试），拒绝时保持 interview_enabled 不变
    await db.prepare('UPDATE applications SET final_status = $1, reviewer_id = $2, updated_at = NOW(), interview_enabled = $4 WHERE id = $3').run(
      nextStatus, 
      req.user.id, 
      req.params.id,
      action === 'pass' ? 0 : appRecord.interview_enabled
    )

    // 记录投递审核日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: action === 'pass' ? '投递审核通过' : '投递审核拒绝',
      targetType: 'application',
      targetId: parseInt(req.params.id),
      targetName: `申请ID:${req.params.id}`,
      details: { action, application_id: req.params.id },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: 'Reviewed', status: nextStatus })
  } catch (err) { next(err) }
})

// 设置面试准入资格
router.post('/:id/enable-interview', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const appId = req.params.id
    console.log(`[enable-interview] 开始处理申请 ${appId}`)
    
    const appRecord = await db.prepare('SELECT * FROM applications WHERE id = $1').get(appId)
    console.log(`[enable-interview] 查询结果:`, appRecord)
    
    if (!appRecord) {
      return res.status(404).json({ code: 404, message: '申请记录不存在' })
    }
    
    // 检查是否已通过复核
    if (appRecord.final_status !== '已通过') {
      return res.status(400).json({ code: 400, message: '只有已通过的申请才能设置面试资格' })
    }

    // 检查该学生是否已有其他进入面试的记录
    const existingInterview = await db.prepare(`
      SELECT a.id, j.title as job_title, j.company as job_company FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.student_id = $1 AND a.interview_enabled = 1 AND a.id != $2
    `).all(appRecord.student_id, appId)

    console.log(`[enable-interview] 已有面试资格:`, existingInterview)

    let replacedApp = null
    if (existingInterview.length > 0) {
      // 取消之前的面试资格
      await db.prepare('UPDATE applications SET interview_enabled = 0 WHERE id = $1').run(existingInterview[0].id)
      replacedApp = existingInterview[0]
    }

    // 设置新的面试资格
    await db.prepare('UPDATE applications SET interview_enabled = 1 WHERE id = $1').run(appId)

    // 记录日志（不阻塞主流程）
    logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '设置面试准入资格',
      targetType: 'application',
      targetId: parseInt(appId),
      targetName: `申请ID:${appId}`,
      details: { 
        application_id: appId,
        student_id: appRecord.student_id,
        replaced_app: replacedApp ? { id: replacedApp.id, job_title: replacedApp.job_title, job_company: replacedApp.job_company } : null
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    }).catch(logErr => console.error('[enable-interview] 记录日志失败:', logErr))

    res.json({ 
      message: replacedApp ? '面试资格已切换' : '面试资格已设置',
      replaced: replacedApp ? { id: replacedApp.id, job_title: replacedApp.job_title, job_company: replacedApp.job_company } : null
    })
  } catch (err) { 
    console.error('[enable-interview] 错误:', err)
    res.status(500).json({ code: 500, message: '服务器错误: ' + err.message })
  }
})

// 取消面试准入资格
router.post('/:id/disable-interview', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const appRecord = await db.prepare('SELECT * FROM applications WHERE id = $1').get(req.params.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: '申请记录不存在' })

    await db.prepare('UPDATE applications SET interview_enabled = 0 WHERE id = $1').run(req.params.id)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '取消面试准入资格',
      targetType: 'application',
      targetId: parseInt(req.params.id),
      targetName: `申请ID:${req.params.id}`,
      details: { application_id: req.params.id, student_id: appRecord.student_id },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '面试资格已取消' })
  } catch (err) { next(err) }
})

export default router
