import express from 'express'
import QRCode from 'qrcode'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { logOperation } from './logs.js'

const router = express.Router()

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

// 获取服务器基础URL
function getBaseUrl() {
  return process.env.BASE_URL || 'http://localhost:5173'
}

// 获取签到二维码状态
router.get('/status', authenticate, requireRole('admin', 'teacher', 'interviewer'), async (req, res, next) => {
  try {
    const config = await db.prepare("SELECT config_value FROM system_configs WHERE config_key = 'signin_qr_enabled'").get()
    const enabled = config?.config_value === 'true'
    
    res.json({
      enabled,
      qr_url: enabled ? null : undefined // 禁用时不返回二维码
    })
  } catch (err) {
    console.error('获取签到状态失败:', err)
    next(err)
  }
})

// 获取签到二维码
router.get('/qr', authenticate, requireRole('admin', 'teacher', 'interviewer'), async (req, res, next) => {
  try {
    const config = await db.prepare("SELECT config_value FROM system_configs WHERE config_key = 'signin_qr_enabled'").get()
    const enabled = config?.config_value === 'true'
    
    if (!enabled) {
      return res.json({
        enabled: false,
        qr_url: null,
        signin_url: null
      })
    }
    
    const signInUrl = `${getBaseUrl()}/student/signin`
    
    // 生成二维码
    const qrDataUrl = await QRCode.toDataURL(signInUrl, {
      width: 300,
      margin: 2,
      color: { dark: '#333333', light: '#ffffff' }
    })

    res.json({
      enabled: true,
      qr_url: qrDataUrl,
      signin_url: signInUrl
    })
  } catch (err) {
    console.error('生成二维码失败:', err)
    next(err)
  }
})

// 设置签到二维码状态（管理员）
router.post('/toggle', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { enabled } = req.body
    const newValue = enabled ? 'true' : 'false'
    
    await db.prepare(
      "UPDATE system_configs SET config_value = $1, updated_at = NOW() WHERE config_key = 'signin_qr_enabled'"
    ).run(newValue)

    // 记录日志
    await recordLog(req, enabled ? '启用签到二维码' : '禁用签到二维码', 'config', null, 'signin_qr_enabled', { enabled: enabled })

    res.json({
      success: true,
      enabled: enabled
    })
  } catch (err) {
    console.error('设置签到状态失败:', err)
    next(err)
  }
})

// 学生扫码签到验证
router.post('/verify', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const { interview_id } = req.body
    const studentId = req.user.id

    // 获取今日日期（使用本地时区）
    const now = new Date()
    const today = now.toISOString().split('T')[0]

    // 如果指定了面试ID，直接签到该面试
    if (interview_id) {
      const interview = await db.prepare(`
        SELECT 
          a.id,
          a.job_id,
          a.interview_time,
          a.interview_location,
          a.signed_in,
          j.title as job_title,
          j.company,
          t.real_name as interviewer_name
        FROM applications a
        JOIN jobs j ON a.job_id = j.id
        LEFT JOIN users t ON a.interview_teacher_id = t.id
        WHERE a.id = $1 
          AND a.student_id = $2
          AND a.final_status = '已通过'
          AND a.interview_teacher_id IS NOT NULL
        LIMIT 1
      `).get(interview_id, studentId)

      if (!interview) {
        return res.status(400).json({
          success: false,
          message: '面试记录不存在'
        })
      }

      // 检查是否已签到
      if (interview.signed_in === 1) {
        return res.status(400).json({
          success: false,
          message: '您已完成签到'
        })
      }

      // 标记签到
      await db.prepare(
        'UPDATE applications SET signed_in = 1, signed_in_at = NOW() WHERE id = $1'
      ).run(interview.id)

      // 记录日志
      await recordLog(req, '面试签到', 'application', parseInt(interview.id), `${interview.company} - ${interview.job_title}`, {
        job_title: interview.job_title,
        company: interview.company,
        interview_time: interview.interview_time,
        interview_location: interview.interview_location,
        interviewer_name: interview.interviewer_name
      })

      return res.json({
        success: true,
        message: '签到成功',
        interview: {
          job_title: interview.job_title,
          company: interview.company,
          interview_time: interview.interview_time,
          interview_location: interview.interview_location,
          interviewer_name: interview.interviewer_name
        }
      })
    }

    // 没有指定面试ID，获取学生今日所有面试
    const interviews = await db.prepare(`
      SELECT 
        a.id,
        a.interview_time,
        a.interview_location,
        a.signed_in,
        j.title as job_title,
        j.company,
        t.real_name as interviewer_name
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN users t ON a.interview_teacher_id = t.id
      WHERE a.student_id = $1 
        AND a.final_status = '已通过'
        AND a.interview_teacher_id IS NOT NULL
        AND DATE(a.interview_time AT TIME ZONE 'UTC') = $2
      ORDER BY a.interview_time
    `).all(studentId, today)

    if (interviews.length === 0) {
      return res.status(400).json({
        success: false,
        message: '今日暂无面试安排'
      })
    }

    // 如果只有一个面试，自动签到
    if (interviews.length === 1) {
      const interview = interviews[0]

      if (interview.signed_in === 1) {
        return res.status(400).json({
          success: false,
          message: '您已完成签到'
        })
      }

      // 自动签到
      await db.prepare(
        'UPDATE applications SET signed_in = 1, signed_in_at = NOW() WHERE id = $1'
      ).run(interview.id)

      // 记录日志
      await recordLog(req, '面试签到', 'application', parseInt(interview.id), `${interview.company} - ${interview.job_title}`, {
        job_title: interview.job_title,
        company: interview.company,
        interview_time: interview.interview_time,
        interview_location: interview.interview_location,
        interviewer_name: interview.interviewer_name
      })

      return res.json({
        success: true,
        message: '签到成功',
        interview: {
          job_title: interview.job_title,
          company: interview.company,
          interview_time: interview.interview_time,
          interview_location: interview.interview_location,
          interviewer_name: interview.interviewer_name
        }
      })
    }

    // 有多个面试，返回列表让用户选择
    return res.json({
      success: true,
      has_multiple: true,
      interviews: interviews.map(i => ({
        id: i.id,
        job_title: i.job_title,
        company: i.company,
        interview_time: i.interview_time,
        interview_location: i.interview_location,
        interviewer_name: i.interviewer_name,
        signed_in: i.signed_in === 1
      }))
    })
  } catch (err) {
    console.error('签到验证失败:', err)
    next(err)
  }
})

// 获取今日签到情况（管理员/教师）
router.get('/students', authenticate, requireRole('admin', 'teacher'), async (req, res, next) => {
  try {
    const today = new Date().toISOString().split('T')[0]

    // 获取今日所有已分配面试的签到情况（根据 interview_time 判断）
    const interviews = await db.prepare(`
      SELECT 
        a.id,
        a.student_id,
        a.job_id,
        a.signed_in,
        a.signed_in_at,
        a.interview_time,
        a.interview_location,
        u.real_name,
        u.username,
        j.title as job_title,
        j.company,
        t.real_name as interviewer_name
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      LEFT JOIN users t ON a.interview_teacher_id = t.id
      WHERE a.final_status = '已通过'
        AND a.interview_teacher_id IS NOT NULL
        AND DATE(a.interview_time AT TIME ZONE 'UTC') = $1
      ORDER BY a.interview_time
    `).all(today)

    const signedCount = interviews.filter(i => i.signed_in === 1).length
    const totalCount = interviews.length

    res.json({
      total: totalCount,
      signed_in: signedCount,
      not_signed: totalCount - signedCount,
      interviews
    })
  } catch (err) {
    console.error('获取签到情况失败:', err)
    next(err)
  }
})

export default router
