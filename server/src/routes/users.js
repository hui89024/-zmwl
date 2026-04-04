import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { role } = req.query
    let sql = 'SELECT id, username, role, real_name, created_at FROM users'
    const params = []
    if (role) { sql += ' WHERE role = ?'; params.push(role) }
    const rows = db.prepare(sql).all(...params)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { username, password, role, real_name } = req.body
    if (!username || !password || !role) {
      return res.status(400).json({ code: 400, message: 'username, password, role are required' })
    }
    if (!['student','teacher','admin'].includes(role)) {
      return res.status(400).json({ code: 400, message: 'Invalid role' })
    }
    const hash = await bcrypt.hash(password, 10)
    const result = db.prepare('INSERT INTO users (username, password_hash, role, real_name) VALUES (?, ?, ?, ?)').run(username, hash, role, real_name)
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ code: 409, message: 'Username already exists' })
    }
    next(err)
  }
})

router.put('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { password, real_name } = req.body
    const updates = []
    const params = []
    if (password !== undefined && password !== '') { updates.push('password_hash = ?'); params.push(await bcrypt.hash(password, 10)) }
    if (real_name !== undefined) { updates.push('real_name = ?'); params.push(real_name) }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(req.params.id)
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params)
    res.json({ message: 'User updated' })
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id)
    res.json({ message: 'User deleted' })
  } catch (err) { next(err) }
})

export default router
