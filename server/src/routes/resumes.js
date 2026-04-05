import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { extractText } from '../utils/parser.js'
import { evaluateResume } from '../utils/ai.js'
import { uploadFile, deleteFile, generateObjectName } from '../utils/storage.js'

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
    const rows = await db.prepare('SELECT id, file_name, auto_score, adjusted_score, status, created_at FROM resumes WHERE student_id = $1 AND status != $2 ORDER BY created_at DESC').all(req.user.id, 'deleted')
    // 解码文件名
    const decodedRows = rows.map(row => ({
      ...row,
      file_name: decodeFileName(row.file_name)
    }))
    res.json(decodedRows)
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
      const aiResult = await evaluateResume(parsedText)

      // 保存到数据库
      const result = await db.prepare('INSERT INTO resumes (student_id, file_path, object_name, file_name, parsed_text, auto_score, adjusted_score) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id').run(
        req.user.id, uploadResult.url, objectName, encodeURIComponent(req.file.originalname), parsedText, aiResult.score, aiResult.score
      )

      res.status(201).json({
        id: result.lastInsertRowid,
        auto_score: aiResult.score,
        reason: aiResult.reason,
        file_name: req.file.originalname
      })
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

export default router
