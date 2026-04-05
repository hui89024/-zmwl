import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

// 获取欢迎语配置（公开接口，登录后使用）
router.get('/welcome-config', authenticate, async (req, res, next) => {
  try {
    const config = await db.prepare('SELECT config_value FROM system_configs WHERE config_key = $1').get('welcome_message')
    res.json({
      message: config ? config.config_value : '欢迎来到职面未来——就业模拟系统'
    })
  } catch (err) { next(err) }
})

// 更新欢迎语配置（仅管理员）
router.put('/welcome-config', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { message } = req.body
    if (!message || message.trim() === '') {
      return res.status(400).json({ code: 400, message: '欢迎语不能为空' })
    }
    await db.prepare('UPDATE system_configs SET config_value = $1, updated_at = NOW() WHERE config_key = $2')
      .run(message.trim(), 'welcome_message')
    res.json({ message: '欢迎语已更新' })
  } catch (err) { next(err) }
})

export default router
