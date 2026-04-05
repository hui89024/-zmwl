import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { signToken, authenticate } from '../middleware/auth.js'

const router = Router()

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body
    const user = await db.prepare('SELECT * FROM users WHERE username = $1').get(username)
    if (!user) return res.status(401).json({ code: 401, message: 'Invalid credentials' })
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return res.status(401).json({ code: 401, message: 'Invalid credentials' })

    // 学生用户检查是否需要强制修改密码
    let requirePasswordChange = false
    if (user.role === 'student' && user.password_changed === 0) {
      requirePasswordChange = true
    }

    const token = signToken({ id: user.id, role: user.role, username: user.username })
    res.json({
      token,
      role: user.role,
      real_name: user.real_name,
      username: user.username,
      require_password_change: requirePasswordChange
    })
  } catch (err) { next(err) }
})

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await db.prepare('SELECT id, username, role, real_name, created_at FROM users WHERE id = $1').get(req.user.id)
    res.json(user)
  } catch (err) { next(err) }
})

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body
    const user = await db.prepare('SELECT * FROM users WHERE id = $1').get(req.user.id)
    const valid = await bcrypt.compare(oldPassword, user.password_hash)
    if (!valid) return res.status(400).json({ code: 400, message: 'Old password incorrect' })
    const hash = await bcrypt.hash(newPassword, 10)
    await db.prepare('UPDATE users SET password_hash = $1, password_changed = 1 WHERE id = $2').run(hash, user.id)
    res.json({ message: 'Password updated' })
  } catch (err) { next(err) }
})

// 强制修改密码（首次登录）
router.post('/force-change-password', authenticate, async (req, res, next) => {
  try {
    const { newPassword } = req.body
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ code: 400, message: '密码长度至少6位' })
    }
    const hash = await bcrypt.hash(newPassword, 10)
    await db.prepare('UPDATE users SET password_hash = $1, password_changed = 1 WHERE id = $2').run(hash, req.user.id)
    res.json({ message: 'Password updated' })
  } catch (err) { next(err) }
})

export default router
