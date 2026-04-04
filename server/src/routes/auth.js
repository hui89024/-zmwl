import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { signToken, authenticate } from '../middleware/auth.js'

const router = Router()

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username)
    if (!user) return res.status(401).json({ code: 401, message: 'Invalid credentials' })
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return res.status(401).json({ code: 401, message: 'Invalid credentials' })
    const token = signToken({ id: user.id, role: user.role, username: user.username })
    res.json({ token, role: user.role, real_name: user.real_name, username: user.username })
  } catch (err) { next(err) }
})

router.get('/me', authenticate, (req, res, next) => {
  try {
    const user = db.prepare('SELECT id, username, role, real_name, created_at FROM users WHERE id = ?').get(req.user.id)
    res.json(user)
  } catch (err) { next(err) }
})

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
    const valid = await bcrypt.compare(oldPassword, user.password_hash)
    if (!valid) return res.status(400).json({ code: 400, message: 'Old password incorrect' })
    const hash = await bcrypt.hash(newPassword, 10)
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id)
    res.json({ message: 'Password updated' })
  } catch (err) { next(err) }
})

export default router
