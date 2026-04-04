import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { extractText } from '../utils/parser.js'
import { evaluateResume } from '../utils/ai.js'

const uploadDir = process.env.UPLOAD_DIR || './uploads'
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(uploadDir, String(req.user.id))
    fs.mkdirSync(dir, { recursive: true })
    cb(null, dir)
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9)
    cb(null, unique + path.extname(file.originalname))
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx']
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, allowed.includes(ext))
  }
})

const router = Router()

router.get('/', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const rows = db.prepare('SELECT id, file_name, auto_score, adjusted_score, status, created_at FROM resumes WHERE student_id = ? ORDER BY created_at DESC').all(req.user.id)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('student'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ code: 400, message: 'Invalid file' })
    const parsedText = await extractText(req.file.path)
    const aiResult = await evaluateResume(parsedText)
    const result = db.prepare('INSERT INTO resumes (student_id, file_path, file_name, parsed_text, auto_score, adjusted_score) VALUES (?, ?, ?, ?, ?, ?)').run(
      req.user.id, req.file.path, req.file.originalname, parsedText, aiResult.score, aiResult.score
    )
    res.status(201).json({ id: result.lastInsertRowid, auto_score: aiResult.score, reason: aiResult.reason })
  } catch (err) { next(err) }
})

router.get('/:id', authenticate, (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM resumes WHERE id = ?').get(req.params.id)
    if (!row) return res.status(404).json({ code: 404, message: 'Not found' })
    if (req.user.role === 'student' && row.student_id !== req.user.id) {
      return res.status(403).json({ code: 403, message: 'Forbidden' })
    }
    res.json(row)
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const resume = db.prepare('SELECT * FROM resumes WHERE id = ? AND student_id = ?').get(req.params.id, req.user.id)
    if (!resume) return res.status(404).json({ code: 404, message: 'Not found' })
    db.prepare("UPDATE resumes SET status = 'deleted' WHERE id = ?").run(req.params.id)
    res.json({ message: 'Deleted' })
  } catch (err) { next(err) }
})

export default router
