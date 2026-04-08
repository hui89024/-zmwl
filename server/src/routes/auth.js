import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { signToken, authenticate } from '../middleware/auth.js'
import { logOperation } from './logs.js'

// 辅助函数：记录操作日志
async function recordLog(req, action, targetType, targetId, targetName, details = {}) {
  await logOperation({
    userId: req.user?.id,
    username: req.user?.username || 'unknown',
    role: req.user?.role || 'unknown',
    action,
    targetType,
    targetId,
    targetName,
    details,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  })
}

const router = Router()

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body
    const user = await db.prepare('SELECT id, username, role, password_hash, password_changed, real_name FROM users WHERE username = $1').get(username)
    if (!user) return res.status(401).json({ code: 401, message: 'Invalid credentials' })
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return res.status(401).json({ code: 401, message: 'Invalid credentials' })

    // 学生用户检查是否需要强制修改密码
    let requirePasswordChange = false
    if (user.role === 'student' && user.password_changed === 0) {
      requirePasswordChange = true
    }

    const token = signToken({ id: user.id, role: user.role, username: user.username })

    // 记录登录日志
    await logOperation({
      userId: user.id,
      username: user.username,
      role: user.role,
      action: '用户登录',
      targetType: 'user',
      targetId: user.id,
      targetName: user.username,
      details: { real_name: user.real_name },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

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
    const user = await db.prepare('SELECT id, password_hash FROM users WHERE id = $1').get(req.user.id)
    const valid = await bcrypt.compare(oldPassword, user.password_hash)
    if (!valid) return res.status(400).json({ code: 400, message: 'Old password incorrect' })
    const hash = await bcrypt.hash(newPassword, 10)
    await db.prepare('UPDATE users SET password_hash = $1, password_changed = 1 WHERE id = $2').run(hash, user.id)

    // 记录日志
    await recordLog(req, '修改密码', 'user', req.user.id, req.user.username, {})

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

    // 记录日志
    await recordLog(req, '首次修改密码', 'user', req.user.id, req.user.username, {})

    res.json({ message: 'Password updated' })
  } catch (err) { next(err) }
})

export default router
