import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db, pool } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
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

// 获取当前用户信息（必须在 /:id 之前定义）
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await db.prepare('SELECT id, username, role, real_name, password_changed FROM users WHERE id = $1').get(req.user.id)
    if (!user) {
      return res.status(404).json({ code: 404, message: 'User not found' })
    }
    res.json(user)
  } catch (err) { next(err) }
})

router.get('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { role } = req.query
    let sql = 'SELECT id, username, role, real_name, password_changed, initial_password, created_at FROM users'
    const params = []
    if (role) { sql += ' WHERE role = $1'; params.push(role) }
    const rows = await db.prepare(sql).all(...params)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { username, password, role, real_name } = req.body
    if (!username || !password || !role) {
      return res.status(400).json({ code: 400, message: 'username, password, role are required' })
    }
    if (!['student','teacher','admin','interviewer'].includes(role)) {
      return res.status(400).json({ code: 400, message: 'Invalid role' })
    }
    const hash = await bcrypt.hash(password, 10)
    const result = await db.prepare('INSERT INTO users (username, password_hash, role, real_name, initial_password) VALUES ($1, $2, $3, $4, $5) RETURNING id').run(username, hash, role, real_name, password)

    // 记录日志
    await recordLog(req, '添加用户', 'user', result.lastInsertRowid, username, { role, real_name })

    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) {
    if (err.message.includes('unique constraint') || err.message.includes('UNIQUE')) {
      return res.status(409).json({ code: 409, message: 'Username already exists' })
    }
    next(err)
  }
})

// 清空用户数据（保留账号密码）- 必须放在 /:id 路由之前
router.post('/:id/clear-data', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const userId = req.params.id

    // 获取用户信息
    const user = await db.prepare('SELECT role, username, real_name FROM users WHERE id = $1').get(userId)
    if (!user) {
      return res.status(404).json({ code: 404, message: '用户不存在' })
    }

    console.log(`[清空数据] 开始清空用户 ${user.username}(${user.role}) 的数据`)

    // 使用事务清空数据
    await db.transaction(async (t) => {
      if (user.role === 'student') {
        // 学生：删除简历、投递、面试、成绩
        // 注意删除顺序：先删除引用其他表的记录，再删除被引用的记录
        // applications 引用 resumes，所以先删除 applications

        // 1. 删除面试记录
        console.log(`[清空数据] 删除面试记录...`)
        try {
          const interviewResult = await t.prepare('DELETE FROM interviews WHERE student_id = $1').run(userId)
          console.log(`[清空数据] 面试记录删除完成: ${interviewResult?.changes || 0} 条`)
        } catch (e) {
          console.log(`[清空数据] 删除面试记录跳过: ${e.message}`)
        }

        // 2. 删除最终成绩
        console.log(`[清空数据] 删除最终成绩...`)
        try {
          const scoreResult = await t.prepare('DELETE FROM final_scores WHERE student_id = $1').run(userId)
          console.log(`[清空数据] 最终成绩删除完成: ${scoreResult?.changes || 0} 条`)
        } catch (e) {
          console.log(`[清空数据] 删除最终成绩跳过: ${e.message}`)
        }

        // 3. 删除申请记录（必须在删除简历之前）
        console.log(`[清空数据] 删除申请记录...`)
        try {
          const appResult = await t.prepare('DELETE FROM applications WHERE student_id = $1').run(userId)
          console.log(`[清空数据] 申请记录删除完成: ${appResult?.changes || 0} 条`)
        } catch (e) {
          console.log(`[清空数据] 删除申请记录跳过: ${e.message}`)
        }

        // 4. 删除简历记录（在申请记录之后）
        console.log(`[清空数据] 删除简历记录...`)
        try {
          const resumeResult = await t.prepare('DELETE FROM resumes WHERE student_id = $1').run(userId)
          console.log(`[清空数据] 简历记录删除完成: ${resumeResult?.changes || 0} 条`)
        } catch (e) {
          console.log(`[清空数据] 删除简历记录跳过: ${e.message}`)
        }

      } else if (user.role === 'teacher' || user.role === 'interviewer') {
        // 教师/面试官：删除面试记录、评分记录，但保留账号
        // 1. 删除面试记录
        console.log(`[清空数据] 删除面试官面试记录...`)
        try {
          const interviewResult = await t.prepare('DELETE FROM interviews WHERE teacher_id = $1').run(userId)
          console.log(`[清空数据] 面试官面试记录删除完成: ${interviewResult?.changes || 0} 条`)
        } catch (e) {
          console.log(`[清空数据] 删除面试官面试记录跳过: ${e.message}`)
        }

        // 2. 将申请记录的 reviewer_id 设为 NULL
        console.log(`[清空数据] 重置申请记录评审人...`)
        try {
          const reviewResult = await t.prepare('UPDATE applications SET reviewer_id = NULL, interview_teacher_id = NULL, interview_time = NULL, interview_location = NULL WHERE reviewer_id = $1 OR interview_teacher_id = $1').run(userId)
          console.log(`[清空数据] 申请记录评审人/面试官重置完成: ${reviewResult?.changes || 0} 条`)
        } catch (e) {
          console.log(`[清空数据] 重置申请记录评审人/面试官跳过: ${e.message}`)
        }
      }
      // 管理员没有业务数据需要清空
    })

    console.log(`[清空数据] 用户 ${user.username} 的数据清空完成`)

    // 记录日志
    await recordLog(req, '清空用户数据', 'user', parseInt(userId), user.username,
      { role: user.role, real_name: user.real_name })

    res.json({ message: '用户数据已清空', cleared: true })
  } catch (err) {
    console.error('[清空数据] 错误:', err.message)
    console.error(err.stack)
    next(err)
  }
})

// 修改用户信息（必须放在 /:id/clear-data 之后）
router.put('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { password, real_name } = req.body
    const userId = req.params.id

    // 获取用户信息用于日志
    const userInfo = await db.prepare('SELECT username, real_name FROM users WHERE id = $1').get(userId)

    const updates = []
    const params = []
    let paramIndex = 1
    const updateDetails = {}

    if (password !== undefined && password !== '') {
      updates.push(`password_hash = $${paramIndex}`)
      params.push(await bcrypt.hash(password, 10))
      paramIndex++
      updates.push(`initial_password = $${paramIndex}`)
      params.push(password)
      paramIndex++
      updateDetails.passwordChanged = true
    }
    if (real_name !== undefined) {
      updates.push(`real_name = $${paramIndex}`)
      params.push(real_name)
      paramIndex++
      updateDetails.real_name = real_name
    }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(userId)
    await db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex}`).run(...params)

    // 记录日志
    await recordLog(req, '修改用户', 'user', parseInt(userId), userInfo?.username, updateDetails)

    res.json({ message: 'User updated' })
  } catch (err) { next(err) }
})

// 删除用户（必须放在 /:id/clear-data 之后）
router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const userId = req.params.id

    // 检查要删除的用户是否是管理员
    const userToDelete = await db.prepare('SELECT role, username, real_name FROM users WHERE id = $1').get(userId)
    if (!userToDelete) {
      return res.status(404).json({ code: 404, message: 'User not found' })
    }

    // 如果是管理员，检查是否还有其他管理员
    if (userToDelete.role === 'admin') {
      const adminCount = await db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'admin'").get()
      if (adminCount.count <= 1) {
        return res.status(400).json({ code: 400, message: '系统必须保留至少一位管理员，无法删除最后一位管理员' })
      }
    }

    // 记录要删除的用户信息用于日志
    const deleteInfo = {
      role: userToDelete.role,
      real_name: userToDelete.real_name,
      username: userToDelete.username
    }

    // 获取客户端连接用于手动控制事务
    const client = await pool.connect()
    
    try {
      await client.query('BEGIN')
      
      // 1. 将操作日志的 user_id 设为 NULL（保留审计记录）
      await client.query('UPDATE operation_logs SET user_id = NULL WHERE user_id = $1', [userId])

      // 2. 清除该用户作为审核人的申请记录
      await client.query('UPDATE applications SET reviewer_id = NULL WHERE reviewer_id = $1', [userId])

      // 3. 清除该用户作为面试官的分配记录
      await client.query('UPDATE applications SET interview_teacher_id = NULL, interview_time = NULL, interview_location = NULL WHERE interview_teacher_id = $1', [userId])

      // 4. 删除面试记录
      await client.query('DELETE FROM interviews WHERE student_id = $1 OR teacher_id = $1', [userId])

      // 5. 删除最终成绩
      await client.query('DELETE FROM final_scores WHERE student_id = $1', [userId])

      // 6. 删除该学生创建的所有申请记录
      await client.query('DELETE FROM applications WHERE student_id = $1', [userId])

      // 7. 删除简历记录
      await client.query('DELETE FROM resumes WHERE student_id = $1', [userId])

      // 8. 删除签到码记录
      await client.query('DELETE FROM sign_in_codes WHERE created_by = $1', [userId])

      // 9. 删除用户创建的岗位
      await client.query('DELETE FROM jobs WHERE admin_id = $1', [userId])

      // 10. 删除面试地点记录
      await client.query('DELETE FROM interview_locations WHERE created_by = $1', [userId])

      // 11. 强制删除用户
      await client.query('DELETE FROM users WHERE id = $1', [userId])
      
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }

    // 记录日志（在事务外执行）
    try {
      await recordLog(req, '删除用户', 'user', parseInt(userId), userToDelete.username, deleteInfo)
    } catch (logErr) {
      console.error('记录日志失败:', logErr.message)
    }

    res.json({ message: 'User deleted' })
  } catch (err) { next(err) }
})

export default router
