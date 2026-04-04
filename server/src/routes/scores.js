import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/my', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM final_scores WHERE student_id = ?').get(req.user.id)
    res.json(row || { resume_score: 0, interview_avg_score: 0, final_score: 0, ai_feedback: '' })
  } catch (err) { next(err) }
})

router.get('/', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT f.*, u.real_name, u.username FROM final_scores f JOIN users u ON f.student_id = u.id ORDER BY f.final_score DESC`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

export default router
