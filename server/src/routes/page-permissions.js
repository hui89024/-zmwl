import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { db } from '../db.js'
import { logOperation } from './logs.js'

const router = Router()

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

// 辅助函数：检查页面是否可访问
export function isPageAccessible(permission) {
  if (!permission) return false
  if (!permission.is_enabled) return false

  const now = new Date()

  // 检查开始时间
  if (permission.start_time) {
    const startTime = new Date(permission.start_time)
    if (now < startTime) return false
  }

  // 检查结束时间
  if (permission.end_time) {
    const endTime = new Date(permission.end_time)
    if (now > endTime) return false
  }

  return true
}

// ============== 公共路由（学生端用）- 放在前面 ==============

// GET /api/page-permissions - 获取当前启用的页面列表（学生端用）
router.get('/page-permissions', authenticate, async (req, res, next) => {
  try {
    const rows = await db.prepare(`
      SELECT page_key, page_name, description, is_enabled, start_time, end_time
      FROM page_permissions
      WHERE is_enabled = TRUE
      ORDER BY page_key
    `).all()

    // 计算每个页面当前是否可访问
    const permissions = rows.map(row => ({
      page_key: row.page_key,
      page_name: row.page_name,
      description: row.description,
      is_enabled: row.is_enabled,
      start_time: row.start_time,
      end_time: row.end_time,
      is_accessible: isPageAccessible(row)
    }))

    res.json(permissions)
  } catch (err) {
    next(err)
  }
})

// GET /api/page-permissions/:key/check - 检查特定页面是否可访问
router.get('/page-permissions/:key/check', authenticate, async (req, res, next) => {
  try {
    const row = await db.prepare(`
      SELECT * FROM page_permissions WHERE page_key = $1
    `).get(req.params.key)

    if (!row) {
      return res.status(404).json({ code: 404, message: '页面不存在' })
    }

    const accessible = isPageAccessible(row)

    res.json({
      page_key: row.page_key,
      page_name: row.page_name,
      is_accessible: accessible,
      start_time: row.start_time,
      end_time: row.end_time,
      message: accessible ? '页面可访问' : '页面当前不可访问'
    })
  } catch (err) {
    next(err)
  }
})

// ============== 管理员路由 - 放在后面 ==============

// GET /api/admin/page-permissions - 获取所有页面权限列表（管理员）
router.get('/admin/page-permissions', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`
      SELECT * FROM page_permissions
      ORDER BY page_key
    `).all()

    // 解析JSON字段并计算当前是否可访问
    const permissions = rows.map(row => ({
      ...row,
      allow_roles: typeof row.allow_roles === 'string' ? JSON.parse(row.allow_roles) : row.allow_roles,
      is_accessible: isPageAccessible(row)
    }))

    res.json(permissions)
  } catch (err) {
    next(err)
  }
})

// GET /api/admin/page-permissions/:key - 获取单个页面权限详情（管理员）
router.get('/admin/page-permissions/:key', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const row = await db.prepare(`
      SELECT * FROM page_permissions WHERE page_key = $1
    `).get(req.params.key)

    if (!row) {
      return res.status(404).json({ code: 404, message: '页面权限配置不存在' })
    }

    res.json({
      ...row,
      allow_roles: typeof row.allow_roles === 'string' ? JSON.parse(row.allow_roles) : row.allow_roles,
      is_accessible: isPageAccessible(row)
    })
  } catch (err) {
    next(err)
  }
})

// PUT /api/admin/page-permissions/:key - 更新页面权限配置（管理员）
router.put('/admin/page-permissions/:key', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { is_enabled, start_time, end_time, description } = req.body

    // 检查权限配置是否存在
    const existing = await db.prepare('SELECT * FROM page_permissions WHERE page_key = $1').get(req.params.key)
    if (!existing) {
      return res.status(404).json({ code: 404, message: '页面权限配置不存在' })
    }

    // 更新权限配置
    await db.prepare(`
      UPDATE page_permissions
      SET is_enabled = $1,
          start_time = $2,
          end_time = $3,
          description = $4,
          updated_at = NOW()
      WHERE page_key = $5
    `).run(
      is_enabled,
      start_time || null,
      end_time || null,
      description || '',
      req.params.key
    )

    // 记录日志
    await recordLog(req, '修改页面权限', 'page_permission', existing.id, existing.page_name, {
      page_key: req.params.key,
      is_enabled,
      start_time,
      end_time
    })

    res.json({ message: '更新成功' })
  } catch (err) {
    next(err)
  }
})

export default router
