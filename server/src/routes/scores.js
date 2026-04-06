import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { logOperation } from './logs.js'

const router = Router()

router.get('/my', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const row = await db.prepare('SELECT * FROM final_scores WHERE student_id = $1').get(req.user.id)
    res.json(row || { resume_score: 0, interview_avg_score: 0, final_score: 0, ai_feedback: '' })
  } catch (err) { next(err) }
})

router.get('/', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`SELECT f.*, u.real_name, u.username FROM final_scores f JOIN users u ON f.student_id = u.id ORDER BY f.final_score DESC`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

// 修改简历评分并重新计算综合成绩
router.put('/:studentId/resume-score', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { studentId } = req.params
    const { resume_score } = req.body

    if (typeof resume_score !== 'number' || resume_score < 0 || resume_score > 100) {
      return res.status(400).json({ code: 400, message: '简历评分必须在 0-100 之间' })
    }

    // 获取当前面试最高分（而非平均分）
    const interviewMax = await db.prepare('SELECT MAX(total_score) as max FROM interviews WHERE student_id = $1').get(studentId)
    const interviewWeightedMax = interviewMax ? (interviewMax.max || 0) : 0
    const interviewRawMax = interviewWeightedMax / 0.7

    // 重新计算综合成绩
    const finalScore = parseFloat((resume_score * 0.3 + interviewRawMax * 0.7).toFixed(2))
    const interviewRawMaxRounded = parseFloat(interviewRawMax.toFixed(2))

    // 更新 final_scores 表
    await db.prepare(`UPDATE final_scores SET resume_score = $1, interview_avg_score = $2, final_score = $3 WHERE student_id = $4`).run(
      resume_score, interviewRawMaxRounded, finalScore, studentId
    )

    // 同时更新 resumes 表的 adjusted_score
    await db.prepare(`UPDATE resumes SET adjusted_score = $1 WHERE student_id = $2 AND status = 'active'`).run(resume_score, studentId)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '修改简历评分',
      targetType: 'score',
      targetId: parseInt(studentId),
      targetName: `学生ID:${studentId}`,
      details: { resume_score, final_score: finalScore },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '简历评分已更新', resume_score, final_score: finalScore })
  } catch (err) { next(err) }
})

export default router
