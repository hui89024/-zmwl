import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { calculateInterviewTotal } from '../utils/score.js'
import { generateInterviewReference } from '../utils/ai.js'

const router = Router()

router.get('/eligible-students', authenticate, requireRole('teacher'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT DISTINCT u.id, u.username, u.real_name, r.id as resume_id, r.adjusted_score as resume_score
      FROM users u
      JOIN applications a ON a.student_id = u.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      WHERE a.final_status = '已通过'
      ORDER BY u.real_name`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/ai-reference', authenticate, requireRole('teacher'), async (req, res, next) => {
  try {
    const { student_id } = req.body
    const resume = db.prepare("SELECT * FROM resumes WHERE student_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(student_id)
    const app = db.prepare(`SELECT a.*, j.title, j.company, j.requirements FROM applications a
      JOIN jobs j ON a.job_id = j.id WHERE a.student_id = ? AND a.final_status = '已通过' ORDER BY a.created_at DESC LIMIT 1`).get(student_id)
    if (!resume || !app) return res.status(400).json({ code: 400, message: '无有效简历或投递记录' })
    const reference = await generateInterviewReference(resume.parsed_text, app)
    res.json({ reference })
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('teacher'), async (req, res, next) => {
  try {
    const { student_id, expression_score, knowledge_score, adaptability_score, professionalism_score, comment } = req.body
    const total = calculateInterviewTotal({ expression_score, knowledge_score, adaptability_score, professionalism_score })
    const result = db.prepare(`INSERT INTO interviews
      (student_id, teacher_id, expression_score, knowledge_score, adaptability_score, professionalism_score, total_score, comment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
      student_id, req.user.id, expression_score, knowledge_score, adaptability_score, professionalism_score, total, comment || ''
    )
    await recalculateFinalScore(student_id)
    res.status(201).json({ id: result.lastInsertRowid, total_score: total })
  } catch (err) { next(err) }
})

router.get('/student/:id', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const rows = db.prepare('SELECT * FROM interviews WHERE student_id = ? ORDER BY created_at DESC').all(req.params.id)
    const avg = db.prepare('SELECT AVG(total_score) as avg FROM interviews WHERE student_id = ?').get(req.params.id)
    res.json({ rows, average: avg.avg || 0 })
  } catch (err) { next(err) }
})

async function recalculateFinalScore(studentId) {
  const resume = db.prepare("SELECT adjusted_score FROM resumes WHERE student_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(studentId)
  const interviewAvg = db.prepare('SELECT AVG(total_score) as avg FROM interviews WHERE student_id = ?').get(studentId)
  const resumeScore = resume ? resume.adjusted_score : 0
  const avg = interviewAvg ? (interviewAvg.avg || 0) : 0
  const final = resumeScore * 0.3 + avg * 0.7
  const { generateFinalFeedback } = await import('../utils/ai.js')
  const apps = db.prepare(`SELECT j.title FROM applications a JOIN jobs j ON a.job_id = j.id WHERE a.student_id = ? AND a.final_status = '已通过'`).all(studentId)
  const jobTitles = apps.map(a => a.title)
  const latestInterview = db.prepare('SELECT * FROM interviews WHERE student_id = ? ORDER BY created_at DESC LIMIT 1').get(studentId)
  const aiFeedback = latestInterview ? await generateFinalFeedback(resumeScore, latestInterview, jobTitles) : ''
  db.prepare(`INSERT INTO final_scores (student_id, resume_score, interview_avg_score, final_score, ai_feedback)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(student_id) DO UPDATE SET
    resume_score=excluded.resume_score, interview_avg_score=excluded.interview_avg_score, final_score=excluded.final_score, ai_feedback=excluded.ai_feedback, generated_at=CURRENT_TIMESTAMP`).run(
    studentId, resumeScore, avg, final, aiFeedback
  )
}

export default router
