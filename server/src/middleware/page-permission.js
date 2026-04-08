import { db } from '../db.js'

/**
 * 检查页面是否可访问
 * @param {object} permission - 页面权限配置
 * @returns {boolean}
 */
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

/**
 * 页面权限检查中间件
 * @param {string} pageKey - 页面标识
 * @returns {function} Express中间件
 */
export function requirePagePermission(pageKey) {
  return async (req, res, next) => {
    try {
      // 查询页面权限配置
      const permission = await db.prepare(`
        SELECT * FROM page_permissions WHERE page_key = $1
      `).get(pageKey)

      // 如果页面不存在或权限配置不存在
      if (!permission) {
        return res.status(404).json({
          code: 404,
          message: '页面不存在或未配置'
        })
      }

      // 检查是否启用
      if (!permission.is_enabled) {
        return res.status(403).json({
          code: 403,
          message: '该功能暂时关闭',
          page_key: pageKey,
          page_name: permission.page_name
        })
      }

      // 检查时间限制
      const now = new Date()

      if (permission.start_time) {
        const startTime = new Date(permission.start_time)
        if (now < startTime) {
          return res.status(403).json({
            code: 403,
            message: `该功能将于 ${startTime.toLocaleString('zh-CN')} 开放`,
            page_key: pageKey,
            page_name: permission.page_name,
            start_time: permission.start_time
          })
        }
      }

      if (permission.end_time) {
        const endTime = new Date(permission.end_time)
        if (now > endTime) {
          return res.status(403).json({
            code: 403,
            message: '该功能已关闭',
            page_key: pageKey,
            page_name: permission.page_name,
            end_time: permission.end_time
          })
        }
      }

      // 权限检查通过
      next()
    } catch (err) {
      next(err)
    }
  }
}
