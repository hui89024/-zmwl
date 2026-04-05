import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { role } = req.query
    let sql = 'SELECT id, username, role, real_name, created_at FROM users'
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
    if (!['student','teacher','admin'].includes(role)) {
      return res.status(400).json({ code: 400, message: 'Invalid role' })
    }
    const hash = await bcrypt.hash(password, 10)
    const result = await db.prepare('INSERT INTO users (username, password_hash, role, real_name) VALUES ($1, $2, $3, $4) RETURNING id').run(username, hash, role, real_name)
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) {
    if (err.message.includes('unique constraint') || err.message.includes('UNIQUE')) {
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
    let paramIndex = 1
    if (password !== undefined && password !== '') { updates.push(`password_hash = $${paramIndex}`); params.push(await bcrypt.hash(password, 10)); paramIndex++ }
    if (real_name !== undefined) { updates.push(`real_name = $${paramIndex}`); params.push(real_name); paramIndex++ }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(req.params.id)
    await db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex}`).run(...params)
    res.json({ message: 'User updated' })
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const userId = req.params.id

    // 使用事务删除关联记录和用户
    await db.transaction(async (t) => {
      // 1. 删除面试记录
      await t.prepare('DELETE FROM interviews WHERE student_id = $1 OR teacher_id = $1').run(userId)

      // 2. 删除最终成绩
      await t.prepare('DELETE FROM final_scores WHERE student_id = $1').run(userId)

      // 3. 删除申请记录（需要先删除关联的interviews，上面已处理）
      await t.prepare('DELETE FROM applications WHERE student_id = $1 OR reviewer_id = $1').run(userId)

      // 4. 删除简历记录
      await t.prepare('DELETE FROM resumes WHERE student_id = $1').run(userId)

      // 5. 删除用户创建的岗位（可选，根据业务需求）
      // 如果有岗位关联，先处理岗位下的申请
      const jobs = await t.prepare('SELECT id FROM jobs WHERE admin_id = $1').all(userId)
      for (const job of jobs) {
        await t.prepare('DELETE FROM applications WHERE job_id = $1').run(job.id)
      }
      await t.prepare('DELETE FROM jobs WHERE admin_id = $1').run(userId)

      // 6. 最后删除用户
      await t.prepare('DELETE FROM users WHERE id = $1').run(userId)
    })

    res.json({ message: 'User deleted' })
  } catch (err) { next(err) }
})

export default router
