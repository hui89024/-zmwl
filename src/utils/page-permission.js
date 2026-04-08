import request from './request.js'

// 缓存权限数据
let permissionsCache = null
let cacheTime = null
const CACHE_DURATION = 60000 // 1分钟缓存

/**
 * 获取当前用户可访问的页面列表
 * @returns {Promise<Array>}
 */
export async function getAccessiblePages() {
  // 检查缓存
  const now = Date.now()
  if (permissionsCache && cacheTime && (now - cacheTime) < CACHE_DURATION) {
    return permissionsCache
  }

  try {
    const pages = await request.get('/api/page-permissions')
    permissionsCache = pages || []
    cacheTime = now
    return permissionsCache
  } catch (error) {
    console.error('获取页面权限失败:', error)
    return []
  }
}

/**
 * 检查特定页面是否可访问
 * @param {string} pageKey - 页面标识
 * @returns {Promise<boolean>}
 */
export async function checkPageAccess(pageKey) {
  try {
    const result = await request.get(`/api/page-permissions/${pageKey}/check`)
    return result.is_accessible
  } catch (error) {
    console.error('检查页面权限失败:', error)
    return false
  }
}

/**
 * 获取页面权限详情
 * @param {string} pageKey - 页面标识
 * @returns {Promise<object>}
 */
export async function getPagePermission(pageKey) {
  try {
    return await request.get(`/api/page-permissions/${pageKey}/check`)
  } catch (error) {
    console.error('获取页面权限详情失败:', error)
    return null
  }
}

/**
 * 清除权限缓存
 */
export function clearPermissionCache() {
  permissionsCache = null
  cacheTime = null
}
