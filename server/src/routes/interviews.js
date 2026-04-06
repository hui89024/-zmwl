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

router.get('/eligible-students', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`SELECT
        u.id, u.username, u.real_name,
        r.id as resume_id, r.file_path as resume_file_path, r.file_name as resume_file_name, r.adjusted_score as resume_score,
        j.id as job_id, j.title as job_title, j.company as job_company, j.category as job_category, j.location as job_location,
        a.id as application_id,
        (SELECT COUNT(*) FROM interviews i WHERE i.student_id = u.id AND i.job_id = j.id) as interview_count
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      WHERE a.final_status = '已通过'
      ORDER BY u.real_name, j.title`).all()
    // 解码文件名
    const decodedRows = rows.map(row => ({
      ...row,
      resume_file_name: decodeFileName(row.resume_file_name)
    }))
    res.json(decodedRows)
  } catch (err) { next(err) }
})

router.post('/ai-reference', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { student_id } = req.body
    const resume = await db.prepare("SELECT * FROM resumes WHERE student_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(student_id)
    const app = await db.prepare(`SELECT a.*, j.title, j.company, j.requirements FROM applications a
      JOIN jobs j ON a.job_id = j.id WHERE a.student_id = $1 AND a.final_status = '已通过' ORDER BY a.created_at DESC LIMIT 1`).get(student_id)
    if (!resume || !app) return res.status(400).json({ code: 400, message: '无有效简历或投递记录' })
    const reference = await generateInterviewReference(resume.parsed_text, app)
    res.json({ reference })
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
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

router.post('/ai-comment', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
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

    res.json({ comment })
  } catch (err) {
    console.error('AI评语接口错误:', err)
    next(err)
  }
})

router.get('/student/:id', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare('SELECT * FROM interviews WHERE student_id = $1 ORDER BY created_at DESC').all(req.params.id)
    const avg = await db.prepare('SELECT AVG(total_score) as avg FROM interviews WHERE student_id = $1').get(req.params.id)
    res.json({ rows, average: avg.avg || 0 })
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

export default router
