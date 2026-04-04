import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, (req, res, next) => {
  try {
    const { category, is_active } = req.query
    let sql = 'SELECT * FROM jobs WHERE 1=1'
    const params = []
    if (category) { sql += ' AND category = ?'; params.push(category) }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active) }
    sql += ' ORDER BY created_at DESC'
    const rows = db.prepare(sql).all(...params)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { title, company, category, description, requirements, location, salary_range, headcount, experience_required, education_required } = req.body
    const result = db.prepare(`INSERT INTO jobs
      (title, company, category, description, requirements, location, salary_range, headcount, experience_required, education_required, admin_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      title, company, category, description, requirements, location, salary_range, headcount || 1, experience_required, education_required, req.user.id
    )
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) { next(err) }
})

router.put('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const fields = ['title', 'company', 'category', 'description', 'requirements', 'location', 'salary_range', 'headcount', 'experience_required', 'education_required', 'is_active']
    const updates = []
    const params = []
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]) }
    }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(req.params.id)
    db.prepare(`UPDATE jobs SET ${updates.join(', ')} WHERE id = ?`).run(...params)
    res.json({ message: 'Job updated' })
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id)
    res.json({ message: 'Job deleted' })
  } catch (err) { next(err) }
})

export default router
