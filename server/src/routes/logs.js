import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

// 获取操作日志列表（仅管理员）
router.get('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const {
      page = 1,
      pageSize = 20,
      action,
      username,
      role,
      startDate,
      endDate
    } = req.query

    const offset = (parseInt(page) - 1) * parseInt(pageSize)
    const limit = parseInt(pageSize)

    // 构建查询条件
    const conditions = []
    const params = []
    let paramIndex = 1

    if (action) {
      conditions.push(`action = $${paramIndex}`)
      params.push(action)
      paramIndex++
    }

    if (username) {
      conditions.push(`username ILIKE $${paramIndex}`)
      params.push(`%${username}%`)
      paramIndex++
    }

    if (role) {
      conditions.push(`role = $${paramIndex}`)
      params.push(role)
      paramIndex++
    }

    if (startDate) {
      conditions.push(`created_at >= $${paramIndex}`)
      params.push(startDate)
      paramIndex++
    }

    if (endDate) {
      conditions.push(`created_at <= $${paramIndex}`)
      params.push(endDate + ' 23:59:59')
      paramIndex++
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    // 查询总数
    const countResult = await db.prepare(`
      SELECT COUNT(*) as total FROM operation_logs ${whereClause}
    `).get(...params)

    // 查询日志数据
    const logs = await db.prepare(`
      SELECT
        id,
        user_id,
        username,
        role,
        action,
        target_type,
        target_id,
        target_name,
        details,
        ip_address,
        created_at
      FROM operation_logs
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `).all(...params, limit, offset)

    // 确保返回数组
    const logsArray = Array.isArray(logs) ? logs : (logs ? [logs] : [])

    res.json({
      data: logsArray,
      total: countResult?.total || 0,
      page: parseInt(page),
      pageSize: limit,
      totalPages: Math.ceil((countResult?.total || 0) / limit)
    })
  } catch (err) {
    next(err)
  }
})

// 获取操作类型列表（用于筛选）
router.get('/actions', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const result = await db.prepare(`
      SELECT DISTINCT action FROM operation_logs ORDER BY action
    `).all()

    res.json({
      actions: Array.isArray(result) ? result.map(r => r.action) : []
    })
  } catch (err) {
    next(err)
  }
})

// 清理旧日志（保留最新的指定数量）
router.delete('/cleanup', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const keepCount = 50 // 保留最新的50条

    // 获取需要删除的日志ID（最前面的，即最旧的）
    const toDelete = await db.prepare(`
      SELECT id FROM operation_logs
      ORDER BY created_at DESC
      OFFSET $1
    `).all(keepCount)

    if (toDelete.length === 0) {
      return res.json({
        success: true,
        message: '暂无需要清理的日志',
        deletedCount: 0
      })
    }

    const deleteIds = toDelete.map(item => item.id)
    const placeholders = deleteIds.map((_, i) => `$${i + 1}`).join(',')

    // 删除旧日志
    const result = await db.prepare(`
      DELETE FROM operation_logs WHERE id IN (${placeholders})
    `).run(...deleteIds)

    res.json({
      success: true,
      message: `成功清理 ${result.changes} 条旧日志`,
      deletedCount: result.changes
    })
  } catch (err) {
    next(err)
  }
})

// 导出日志为CSV
router.get('/export', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { action, username, role, startDate, endDate } = req.query

    // 构建查询条件
    const conditions = []
    const params = []
    let paramIndex = 1

    if (action) {
      conditions.push(`action = $${paramIndex}`)
      params.push(action)
      paramIndex++
    }

    if (username) {
      conditions.push(`username ILIKE $${paramIndex}`)
      params.push(`%${username}%`)
      paramIndex++
    }

    if (role) {
      conditions.push(`role = $${paramIndex}`)
      params.push(role)
      paramIndex++
    }

    if (startDate) {
      conditions.push(`created_at >= $${paramIndex}`)
      params.push(startDate)
      paramIndex++
    }

    if (endDate) {
      conditions.push(`created_at <= $${paramIndex}`)
      params.push(endDate + ' 23:59:59')
      paramIndex++
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    // 查询所有符合条件的日志
    const logs = await db.prepare(`
      SELECT
        id,
        username,
        role,
        action,
        target_type,
        target_name,
        details,
        ip_address,
        created_at
      FROM operation_logs
      ${whereClause}
      ORDER BY created_at DESC
    `).all(...params)

    const logsArray = Array.isArray(logs) ? logs : (logs ? [logs] : [])

    // 构建CSV内容
    const headers = ['序号', '操作时间', '用户名', '角色', '操作类型', '操作对象', '对象名称', 'IP地址', '详情']
    const rows = logsArray.map((log, index) => [
      index + 1,
      formatDateTime(log.created_at),
      log.username,
      getRoleText(log.role),
      log.action,
      log.target_type || '-',
      log.target_name || '-',
      log.ip_address || '-',
      formatDetails(log.details)
    ])

    // CSV 转义处理：将双引号替换为两个双引号，并用双引号包裹包含特殊字符的单元格
    const escapeCsv = (cell) => {
      const str = String(cell)
      // 如果包含逗号、双引号或换行符，需要用双引号包裹
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`
      }
      return str
    }

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCsv).join(','))
    ].join('\n')

    const BOM = '\uFEFF'
    const blob = Buffer.from(BOM + csvContent, 'utf-8')

    const filename = 'logs_' + new Date().toISOString().slice(0, 10) + '.csv'

    res.set('Content-Type', 'text/csv; charset=utf-8')
    res.set('Content-Disposition', 'attachment; filename="' + filename + '"')
    res.set('Content-Length', blob.length)
    res.send(blob)
  } catch (err) {
    next(err)
  }
})

// 记录操作日志的辅助函数
export async function logOperation(data) {
  try {
    const {
      userId,
      username,
      role,
      action,
      targetType,
      targetId,
      targetName,
      details,
      ipAddress,
      userAgent
    } = data

    await db.prepare(`
      INSERT INTO operation_logs
        (user_id, username, role, action, target_type, target_id, target_name, details, ip_address, user_agent)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `).run(
      userId,
      username,
      role,
      action,
      targetType || null,
      targetId || null,
      targetName || null,
      details ? JSON.stringify(details) : null,
      ipAddress || null,
      userAgent || null
    )
  } catch (err) {
    console.error('记录操作日志失败:', err)
  }
}

// 格式化日期时间
function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 获取角色文本
function getRoleText(role) {
  const map = { student: '学生', teacher: '教师', admin: '管理员' }
  return map[role] || role
}

// 格式化详情
function formatDetails(details) {
  if (!details) return '-'
  try {
    if (typeof details === 'string') {
      details = JSON.parse(details)
    }
    return Object.entries(details)
      .map(([key, value]) => `${key}: ${value}`)
      .join('; ')
  } catch {
    return String(details)
  }
}

export default router
