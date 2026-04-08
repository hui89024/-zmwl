import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { extractText } from '../utils/parser.js'
import { evaluateResume, reEvaluateResume, generateResumeModification, generateSimpleComment } from '../utils/ai.js'
import { uploadFile, deleteFile, generateObjectName, getPresignedUrl } from '../utils/storage.js'
import { logOperation } from './logs.js'

const tempDir = process.env.TEMP_DIR || './temp'
fs.mkdirSync(tempDir, { recursive: true })

// 使用内存存储，上传到对象存储
const storage = multer.memoryStorage()

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf']
    // 修复中文文件名编码问题
    const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8')
    const ext = path.extname(originalName).toLowerCase()
    // 将修复后的文件名保存到 file 对象中
    file.originalname = originalName
    cb(null, allowed.includes(ext))
  }
})

const router = Router()

// 解码文件名，处理中文乱码
function decodeFileName(fileName) {
  if (!fileName) return '未命名文件'
  try {
    // 尝试解码 URI 编码的文件名
    return decodeURIComponent(fileName)
  } catch {
    // 如果解码失败，返回原始文件名
    return fileName
  }
}

router.get('/', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const rows = await db.prepare('SELECT id, file_name, auto_score, adjusted_score, ai_suggestion, status, modification_type, previous_suggestion, ai_dimensions, previous_score, improvement, new_strengths, remaining_issues, new_issues, created_at FROM resumes WHERE student_id = $1 AND status != $2 ORDER BY created_at DESC').all(req.user.id, 'deleted')
    // 解码文件名
    const decodedRows = rows.map(row => ({
      ...row,
      file_name: decodeFileName(row.file_name),
      ai_dimensions: typeof row.ai_dimensions === 'string' ? JSON.parse(row.ai_dimensions) : row.ai_dimensions
    }))
    res.json(decodedRows)
  } catch (err) { next(err) }
})

// 获取所有学生的简历列表（教师/管理员查看）
router.get('/all', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`
      SELECT 
        r.id as resume_id,
        r.file_name,
        r.auto_score,
        r.adjusted_score,
        r.ai_suggestion,
        r.modification_type,
        r.previous_suggestion,
        r.ai_dimensions,
        r.previous_score,
        r.improvement,
        r.new_strengths,
        r.remaining_issues,
        r.new_issues,
        r.created_at,
        u.id as student_id,
        u.username,
        u.real_name
      FROM resumes r
      JOIN users u ON r.student_id = u.id
      WHERE r.status != 'deleted'
      ORDER BY r.created_at DESC
    `).all()

    // 解码文件名
    const decodedRows = rows.map(row => ({
      ...row,
      file_name: decodeFileName(row.file_name),
      ai_dimensions: typeof row.ai_dimensions === 'string' ? JSON.parse(row.ai_dimensions) : row.ai_dimensions
    }))
    res.json(decodedRows)
  } catch (err) { next(err) }
})

// 获取简历下载 URL（预签名 URL，无需认证）
router.get('/:id/download', authenticate, async (req, res, next) => {
  try {
    const resume = await db.prepare('SELECT object_name, file_name FROM resumes WHERE id = $1').get(req.params.id)
    if (!resume) return res.status(404).json({ code: 404, message: '简历不存在' })

    // 检查权限
    if (req.user.role === 'student' && resume.student_id !== req.user.id) {
      return res.status(403).json({ code: 403, message: '无权限查看此简历' })
    }

    // 生成预签名 URL（24小时有效）
    const presignedUrl = await getPresignedUrl(resume.object_name, 24 * 60 * 60)
    res.json({
      url: presignedUrl,
      file_name: decodeFileName(resume.file_name)
    })
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('student'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ code: 400, message: 'Invalid file' })

    // 生成对象存储路径
    const objectName = generateObjectName(req.user.id, req.file.originalname)

    // 上传到对象存储（失败直接报错）
    const uploadResult = await uploadFile(objectName, req.file.buffer, req.file.mimetype)

    // 先保存到临时文件以提取文本
    const tempPath = path.join(tempDir, `temp-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(req.file.originalname)}`)
    fs.writeFileSync(tempPath, req.file.buffer)

    try {
      const parsedText = await extractText(tempPath)
      let aiResult = await evaluateResume(parsedText)

      // 检查学生是否已有简历记录
      const existingResume = await db.prepare('SELECT * FROM resumes WHERE student_id = $1 AND status != $2 ORDER BY created_at DESC LIMIT 1').get(req.user.id, 'deleted')

      if (existingResume) {
        // 学生已有简历，需要删除旧记录，创建新记录

        // 获取修改类型参数：suggestion_modified 或 student_modified
        const modificationType = req.body.modification_type || 'student_modified'

        // 如果是从意见修改，需要保存原意见
        let previousSuggestion = null
        if (modificationType === 'suggestion_modified') {
          previousSuggestion = existingResume.ai_suggestion || ''
        }

        // 删除旧的对象存储文件
        if (existingResume.object_name) {
          try {
            await deleteFile(existingResume.object_name)
          } catch (e) {
            console.error('删除旧简历文件失败:', e)
          }
        }

        // 标记旧记录为已删除
        await db.prepare("UPDATE resumes SET status = 'deleted' WHERE id = $1").run(existingResume.id)

        // 如果有历史评分，使用二次评分
        if (existingResume.auto_score !== null && existingResume.auto_score !== undefined) {
          const previousDimensions = existingResume.ai_dimensions ? JSON.parse(existingResume.ai_dimensions) : null
          aiResult = await reEvaluateResume(parsedText, existingResume.auto_score, existingResume.ai_suggestion || '', previousDimensions)
        }

        // 创建新记录，清空老师评价，保留修改类型标识
        const result = await db.prepare(
          'INSERT INTO resumes (student_id, file_path, object_name, file_name, parsed_text, auto_score, adjusted_score, ai_suggestion, modification_type, previous_suggestion, ai_dimensions, previous_score, improvement, new_strengths, remaining_issues, new_issues) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) RETURNING id'
        ).run(
          req.user.id,
          uploadResult.url,
          objectName,
          encodeURIComponent(req.file.originalname),
          parsedText,
          aiResult.score,
          aiResult.score,
          '', // 清空老师意见 - AI评估失败消息不应保存到这里
          modificationType,
          previousSuggestion,
          JSON.stringify(aiResult.dimensions || {}),
          existingResume.auto_score || null, // 保存上次评分用于对比
          aiResult.improvement || null,
          aiResult.newStrengths || null,
          aiResult.remainingIssues || null,
          aiResult.newIssues || null
        )

        // 记录日志 - 重新上传简历
        await logOperation({
          userId: req.user.id,
          username: req.user.username,
          role: req.user.role,
          action: '重新上传简历',
          targetType: 'resume',
          targetId: parseInt(result.lastInsertRowid),
          targetName: req.file.originalname,
          details: { file_name: req.file.originalname, score: aiResult.score, modification_type: modificationType },
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        })

        res.status(201).json({
          id: result.lastInsertRowid,
          auto_score: aiResult.score,
          reason: aiResult.reason,
          dimensions: aiResult.dimensions || {},
          improved: aiResult.improved,
          improvement: aiResult.improvement,
          new_strengths: aiResult.newStrengths,
          remaining_issues: aiResult.remainingIssues,
          new_issues: aiResult.newIssues,
          file_name: req.file.originalname,
          modification_type: modificationType,
          previous_suggestion: previousSuggestion,
          previous_score: existingResume.auto_score
        })
      } else {
        // 新建模式（学生第一次上传）
        // 注意：ai_suggestion 字段只存储教师评价，不存储AI评估结果或错误消息
        const result = await db.prepare(
          'INSERT INTO resumes (student_id, file_path, object_name, file_name, parsed_text, auto_score, adjusted_score, ai_suggestion, ai_dimensions) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id'
        ).run(
          req.user.id,
          uploadResult.url,
          objectName,
          encodeURIComponent(req.file.originalname),
          parsedText,
          aiResult.score,
          aiResult.score,
          '', // ai_suggestion 只存储教师评价，不存储AI评估结果
          JSON.stringify(aiResult.dimensions || {})
        )

        // 记录日志 - 上传简历
        await logOperation({
          userId: req.user.id,
          username: req.user.username,
          role: req.user.role,
          action: '上传简历',
          targetType: 'resume',
          targetId: parseInt(result.lastInsertRowid),
          targetName: req.file.originalname,
          details: { file_name: req.file.originalname, score: aiResult.score },
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        })

        res.status(201).json({
          id: result.lastInsertRowid,
          auto_score: aiResult.score,
          reason: aiResult.reason,
          dimensions: aiResult.dimensions || {},
          file_name: req.file.originalname
        })
      }
    } finally {
      // 清理临时文件
      try {
        fs.unlinkSync(tempPath)
      } catch {}
    }
  } catch (err) {
    console.error('Upload error:', err)
    next(err)
  }
})

router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const row = await db.prepare('SELECT * FROM resumes WHERE id = $1').get(req.params.id)
    if (!row) return res.status(404).json({ code: 404, message: 'Not found' })
    if (req.user.role === 'student' && row.student_id !== req.user.id) {
      return res.status(403).json({ code: 403, message: 'Forbidden' })
    }
    // 解码文件名
    row.file_name = decodeFileName(row.file_name)
    res.json(row)
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const resume = await db.prepare('SELECT * FROM resumes WHERE id = $1 AND student_id = $2').get(req.params.id, req.user.id)
    if (!resume) return res.status(404).json({ code: 404, message: 'Not found' })

    // 从对象存储删除
    if (resume.object_name) {
      await deleteFile(resume.object_name)
    }

    await db.prepare("UPDATE resumes SET status = 'deleted' WHERE id = $1").run(req.params.id)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '删除简历',
      targetType: 'resume',
      targetId: parseInt(req.params.id),
      targetName: decodeFileName(resume.file_name),
      details: { file_name: decodeFileName(resume.file_name) },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: 'Deleted' })
  } catch (err) { next(err) }
})

// 修改简历成绩（教师/管理员在投递复核时使用）
router.post('/:id/score', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { score } = req.body
    if (score === undefined || score === null || score < 0 || score > 100) {
      return res.status(400).json({ code: 400, message: '成绩必须在0-100之间' })
    }

    const resume = await db.prepare('SELECT * FROM resumes WHERE id = $1').get(req.params.id)
    if (!resume) return res.status(404).json({ code: 404, message: '简历不存在' })

    await db.prepare('UPDATE resumes SET adjusted_score = $1 WHERE id = $2').run(score, req.params.id)
    res.json({ message: '成绩已更新', score })
  } catch (err) { next(err) }
})

// 更新简历建议/意见（教师/管理员使用）
router.put('/:id/suggestion', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { suggestion } = req.body

    const resume = await db.prepare('SELECT * FROM resumes WHERE id = $1').get(req.params.id)
    if (!resume) return res.status(404).json({ code: 404, message: '简历不存在' })

    await db.prepare('UPDATE resumes SET ai_suggestion = $1 WHERE id = $2').run(suggestion || '', req.params.id)
    res.json({ message: '建议已更新', suggestion })
  } catch (err) { next(err) }
})

// AI生成简历评价（基于简历文本）
router.post('/:id/ai-suggestion', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { type } = req.body // type: 'modify' | 'praise'
    const resume = await db.prepare('SELECT parsed_text, auto_score FROM resumes WHERE id = $1').get(req.params.id)
    if (!resume) return res.status(404).json({ code: 404, message: '简历不存在' })

    if (!resume.parsed_text) {
      return res.status(400).json({ code: 400, message: '简历文本为空，无法生成评价' })
    }

    let suggestion = ''
    if (type === 'modify') {
      // 生成修改意见（简洁明了，告诉学生具体要改什么）
      suggestion = await generateResumeModification(resume.parsed_text, resume.auto_score)
    } else {
      // 生成评价（30字以内，大白话）
      suggestion = await generateSimpleComment(resume.parsed_text, resume.auto_score)
    }

    res.json({
      message: 'AI生成成功',
      suggestion
    })
  } catch (err) {
    console.error('AI生成评价失败:', err)
    next(err)
  }
})

// 更新简历修改状态（教师使用，评价后清空 modification_type）
router.put('/:id/modification-type', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const { modification_type } = req.body

    const resume = await db.prepare('SELECT * FROM resumes WHERE id = $1').get(req.params.id)
    if (!resume) return res.status(404).json({ code: 404, message: '简历不存在' })

    await db.prepare('UPDATE resumes SET modification_type = $1 WHERE id = $2').run(modification_type || 'active', req.params.id)
    res.json({ message: '修改状态已更新' })
  } catch (err) { next(err) }
})

// 撤销简历评价（教师/管理员使用）
router.post('/:id/revoke-evaluation', authenticate, requireRole('teacher', 'admin'), async (req, res, next) => {
  try {
    const resume = await db.prepare('SELECT * FROM resumes WHERE id = $1').get(req.params.id)
    if (!resume) return res.status(404).json({ code: 404, message: '简历不存在' })

    // 清空评价和修改意见，重置为未评价状态
    await db.prepare(`
      UPDATE resumes
      SET ai_suggestion = '',
          modification_type = 'active',
          previous_suggestion = NULL
      WHERE id = $1
    `).run(req.params.id)

    // 记录日志
    await logOperation({
      userId: req.user.id,
      username: req.user.username,
      role: req.user.role,
      action: '撤销简历评价',
      targetType: 'resume',
      targetId: parseInt(req.params.id),
      targetName: decodeFileName(resume.file_name),
      details: { file_name: decodeFileName(resume.file_name) },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    })

    res.json({ message: '评价已撤销' })
  } catch (err) { next(err) }
})

export default router
