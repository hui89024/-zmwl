import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { evaluateJobMatch } from '../utils/ai.js'

const router = Router()

const COUNTABLE_STATUSES = ["'待审核'", "'建议通过'", "'建议不通过'", "'已通过'"]

function getActiveApplicationCount(studentId) {
  const row = db.prepare(`SELECT COUNT(*) as count FROM applications WHERE student_id = ? AND final_status IN (${COUNTABLE_STATUSES.join(',')})`).get(studentId)
  return row.count
}

router.get('/', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT a.*, j.title as job_title, j.company as job_company, r.file_name as resume_name
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN resumes r ON a.resume_id = r.id
      WHERE a.student_id = ? ORDER BY a.created_at DESC`).all(req.user.id)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const { job_id, resume_id } = req.body
    if (getActiveApplicationCount(req.user.id) >= 5) {
      return res.status(400).json({ code: 400, message: '最多同时投递 5 个岗位' })
    }
    const resume = db.prepare("SELECT * FROM resumes WHERE id = ? AND student_id = ? AND status = 'active'").get(resume_id, req.user.id)
    if (!resume) return res.status(400).json({ code: 400, message: '简历无效' })
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id)
    if (!job) return res.status(404).json({ code: 404, message: '岗位不存在' })
    const match = await evaluateJobMatch(resume.parsed_text, job)
    const status = match.pass_recommendation ? '建议通过' : '建议不通过'
    const result = db.prepare('INSERT INTO applications (student_id, job_id, resume_id, ai_match_score, ai_suggestion, final_status) VALUES (?, ?, ?, ?, ?, ?)').run(
      req.user.id, job_id, resume_id, match.match_score, match.suggestion, status
    )
    res.status(201).json({ id: result.lastInsertRowid, status, match })
  } catch (err) { next(err) }
})

router.post('/:id/withdraw', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const appRecord = db.prepare('SELECT * FROM applications WHERE id = ? AND student_id = ?').get(req.params.id, req.user.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: 'Not found' })
    if (!['待审核', '建议通过', '建议不通过'].includes(appRecord.final_status)) {
      return res.status(400).json({ code: 400, message: '当前状态不可撤销' })
    }
    db.prepare("UPDATE applications SET final_status = '已撤回' WHERE id = ?").run(req.params.id)
    res.json({ message: 'Withdrawn' })
  } catch (err) { next(err) }
})

router.get('/review', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT a.*, u.real_name as student_name, j.title as job_title, j.company as job_company
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      WHERE a.final_status IN ('待审核','建议通过','建议不通过') ORDER BY a.created_at DESC`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/:id/review', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const { action } = req.body
    const appRecord = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: 'Not found' })
    if (!['待审核', '建议通过', '建议不通过'].includes(appRecord.final_status)) {
      return res.status(400).json({ code: 400, message: '当前状态不可复核' })
    }
    const nextStatus = action === 'pass' ? '已通过' : '未通过'
    db.prepare('UPDATE applications SET final_status = ?, reviewer_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(nextStatus, req.user.id, req.params.id)
    res.json({ message: 'Reviewed', status: nextStatus })
  } catch (err) { next(err) }
})

export default router
