import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { logOperation } from './logs.js'
import { analyzeJobMatch } from '../utils/ai.js'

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

// AI 分析所有岗位匹配度
router.post('/analyze-matches', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    // 获取学生当前激活的简历
    const resume = await db.prepare("SELECT * FROM resumes WHERE student_id = $1 AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(req.user.id)
    if (!resume || !resume.parsed_text) {
      return res.status(400).json({ code: 400, message: '请先上传简历' })
    }

    // 获取所有活跃岗位
    const jobs = await db.prepare('SELECT * FROM jobs WHERE is_active = 1').all()

    const results = []
    // 逐个分析岗位（这里用串行，避免同时大量 AI 调用）
    for (const job of jobs) {
      try {
        const match = await analyzeJobMatch(resume.parsed_text, job)

        // 保存或更新匹配结果
        await db.prepare(`
          INSERT INTO job_resume_matches (student_id, job_id, match_score, match_label, match_reason, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
          ON CONFLICT (student_id, job_id)
          DO UPDATE SET match_score = $3, match_label = $4, match_reason = $5, updated_at = NOW()
        `).run(req.user.id, job.id, match.match_score, match.match_label, match.match_reason)

        results.push({ job_id: job.id, ...match })
      } catch (err) {
        console.error(`分析岗位 ${job.id} 失败:`, err)
        // 继续分析其他岗位
      }
    }

    res.json({ analyzed: results.length, total: jobs.length, results })
  } catch (err) { next(err) }
})

export default router
