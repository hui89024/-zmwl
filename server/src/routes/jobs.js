import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { logOperation } from './logs.js'

const router = Router()

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { category, is_active, include_matches } = req.query
    let sql = 'SELECT * FROM jobs WHERE 1=1'
    const params = []
    let paramIndex = 1
    if (category) { sql += ` AND category = $${paramIndex}`; params.push(category); paramIndex++ }
    if (is_active !== undefined) { sql += ` AND is_active = $${paramIndex}`; params.push(is_active); paramIndex++ }
    sql += ' ORDER BY created_at DESC'
    const rows = await db.prepare(sql).all(...params)

    // 查询每个岗位的已投递人数
    const COUNTABLE_STATUSES = ["'待审核'", "'建议通过'", "'建议不通过'", "'已通过'"]
    for (const job of rows) {
      const countRow = await db.prepare(`SELECT COUNT(*) as count FROM applications WHERE job_id = $1 AND final_status IN (${COUNTABLE_STATUSES.join(',')})`).get(job.id)
      job.applied_count = countRow.count
    }

    // 如果需要包含匹配度，查询当前用户的匹配数据
    if (include_matches === 'true' && req.user) {
      for (const job of rows) {
        const matchRow = await db.prepare(
          'SELECT match_score, match_label, match_reason FROM job_resume_matches WHERE student_id = $1 AND job_id = $2'
        ).get(req.user.id, job.id)
        if (matchRow) {
          job.match_score = matchRow.match_score
          job.match_label = matchRow.match_label
          job.match_reason = matchRow.match_reason
        }
      }
    }

    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { title, company, category, description, requirements, location, salary_range, headcount, experience_required, education_required } = req.body
    const result = await db.prepare(`INSERT INTO jobs
      (title, company, category, description, requirements, location, salary_range, headcount, experience_required, education_required, admin_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`).run(
      title, company, category, description, requirements, location, salary_range, headcount || 1, experience_required, education_required, req.user.id
    )

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '添加岗位',
      targetType: 'job',
      targetId: result.lastInsertRowid,
      targetName: title,
      details: { company, title, category },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) { next(err) }
})

router.put('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const fields = ['title', 'company', 'category', 'description', 'requirements', 'location', 'salary_range', 'headcount', 'experience_required', 'education_required', 'is_active']
    const updates = []
    const params = []
    let paramIndex = 1
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f} = $${paramIndex}`); params.push(req.body[f]); paramIndex++ }
    }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(req.params.id)
    await db.prepare(`UPDATE jobs SET ${updates.join(', ')} WHERE id = $${paramIndex}`).run(...params)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '修改岗位',
      targetType: 'job',
      targetId: parseInt(req.params.id),
      targetName: req.body.title || `岗位ID:${req.params.id}`,
      details: { updated_fields: updates.map((u, i) => fields[i]) },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: 'Job updated' })
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    // 先获取岗位信息用于日志
    const job = await db.prepare('SELECT title FROM jobs WHERE id = $1').get(req.params.id)

    await db.prepare('DELETE FROM jobs WHERE id = $1').run(req.params.id)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除岗位',
      targetType: 'job',
      targetId: parseInt(req.params.id),
      targetName: job?.title || `岗位ID:${req.params.id}`,
      details: {},
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: 'Job deleted' })
  } catch (err) { next(err) }
})

export default router
