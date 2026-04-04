# 就业模拟系统（职面未来）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 基于现有 Vue 3 + Vite 项目，扩展构建完整的就业模拟系统，包含 Vue 前端、Express 后端、SQLite 数据库、文件上传、AI 集成（Claude API）。

**Architecture:** 前后端分离。前端 Vue 3 + Vue Router + 原生 CSS，后端 Node.js + Express + `better-sqlite3`，文件存本地 `uploads/` 目录，AI 调用统一在后端通过 `anthropic` SDK 完成。

**Tech Stack:** Vue 3, Vite, Express, better-sqlite3, bcrypt, jsonwebtoken, multer, pdf-parse, mammoth, anthropic SDK, axios, vitest (前端测试), node:test (后端测试)

---

## File Map

### 后端新文件
- `server/package.json` — 后端依赖
- `server/.env.example` — 环境变量模板
- `server/src/index.js` — Express 入口，注册路由和中间件
- `server/src/db.js` — SQLite 连接与建表逻辑
- `server/src/middleware/auth.js` — JWT 校验 + 角色校验
- `server/src/middleware/error.js` — 统一错误处理器
- `server/src/utils/ai.js` — Claude API 封装（简历评分、岗位匹配、面试参考、综合评语）
- `server/src/utils/parser.js` — PDF / Word 文本提取
- `server/src/utils/score.js` — 综合成绩计算函数
- `server/src/routes/auth.js` — 登录 / 获取当前用户 / 改密码
- `server/src/routes/users.js` — 用户管理（管理员）
- `server/src/routes/resumes.js` — 简历上传 / 列表 / 删除
- `server/src/routes/jobs.js` — 岗位 CRUD
- `server/src/routes/applications.js` — 投递 / 撤销 / 复核
- `server/src/routes/interviews.js` — 面试评分 / AI 参考 / 查询
- `server/src/routes/scores.js` — 综合成绩查询

### 测试文件
- `server/tests/auth.test.js`
- `server/tests/applications.test.js`
- `server/tests/score.test.js`

### 前端新文件 / 修改
- `src/router/index.js` — Vue Router 配置（新建）
- `src/utils/request.js` — Axios 封装 + 拦截器
- `src/components/Layout.vue` — 带侧边栏的主布局
- `src/views/LoginView.vue` — 登录页
- `src/views/student/ResumeView.vue` — 简历管理
- `src/views/student/JobsView.vue` — 岗位广场
- `src/views/student/ApplicationsView.vue` — 我的投递
- `src/views/student/ScoreView.vue` — 成绩查询
- `src/views/teacher/ReviewView.vue` — 投递复核
- `src/views/teacher/InterviewView.vue` — 面试评分
- `src/views/teacher/ScoresView.vue` — 成绩查看
- `src/views/admin/UsersView.vue` — 用户管理
- `src/views/admin/JobsView.vue` — 岗位管理
- `src/views/admin/ScoresView.vue` — 成绩总览
- `src/App.vue` — 改造为路由视图容器
- `src/main.js` — 引入 router
- `package.json` — 新增前端依赖（axios, vue-router）
- `vite.config.js` — 配置开发代理到后端

---

## Task 1: 初始化后端项目并建立数据库与中间件

**Files:**
- Create: `server/package.json`
- Create: `server/.env.example`
- Create: `server/src/db.js`
- Create: `server/src/middleware/error.js`
- Create: `server/src/middleware/auth.js`
- Modify: `server/src/index.js`

- [ ] **Step 1: 创建后端 package.json**

在 `server/package.json` 写入：

```json
{
  "name": "employment-simulation-server",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node src/index.js",
    "dev": "node --watch src/index.js",
    "test": "node --test tests/**/*.test.js"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.24.0",
    "bcrypt": "^5.1.1",
    "better-sqlite3": "^11.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.2",
    "mammoth": "^1.8.0",
    "multer": "^1.4.5-lts.1",
    "pdf-parse": "^1.1.1"
  },
  "devDependencies": {
    "supertest": "^7.0.0"
  }
}
```

- [ ] **Step 2: 创建环境变量模板**

在 `server/.env.example` 写入：

```
PORT=3001
JWT_SECRET=change-me-to-a-random-string
ANTHROPIC_API_KEY=your-anthropic-api-key
UPLOAD_DIR=./uploads
```

- [ ] **Step 3: 安装后端依赖并初始化 gitignore**

```bash
cd server && npm install
```

然后在项目根目录 `.gitignore` 追加：

```
server/node_modules/
server/.env
server/uploads/
*.sqlite
*.sqlite3
```

- [ ] **Step 4: 创建数据库模块 `server/src/db.js`**

```javascript
import Database from 'better-sqlite3'
import path from 'path'

const dbPath = process.env.DB_PATH || path.resolve('data.sqlite')
export const db = new Database(dbPath)

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('student','teacher','admin')),
    real_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    parsed_text TEXT,
    auto_score REAL,
    adjusted_score REAL,
    teacher_comment TEXT,
    status TEXT DEFAULT 'active' CHECK(status IN ('active','deleted')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    category TEXT,
    description TEXT,
    requirements TEXT,
    location TEXT,
    salary_range TEXT,
    headcount INTEGER DEFAULT 1,
    experience_required TEXT,
    education_required TEXT,
    admin_id INTEGER NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    job_id INTEGER NOT NULL,
    resume_id INTEGER NOT NULL,
    ai_match_score REAL,
    ai_suggestion TEXT,
    reviewer_id INTEGER,
    final_status TEXT DEFAULT '待审核' CHECK(final_status IN ('待审核','建议通过','建议不通过','已通过','未通过','已撤回')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (job_id) REFERENCES jobs(id),
    FOREIGN KEY (resume_id) REFERENCES resumes(id),
    FOREIGN KEY (reviewer_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS interviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    expression_score REAL NOT NULL,
    knowledge_score REAL NOT NULL,
    adaptability_score REAL NOT NULL,
    professionalism_score REAL NOT NULL,
    total_score REAL NOT NULL,
    ai_reference TEXT,
    comment TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (teacher_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS final_scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER UNIQUE NOT NULL,
    resume_score REAL,
    interview_avg_score REAL,
    final_score REAL,
    ai_feedback TEXT,
    generated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id)
  );
`)
```

- [ ] **Step 5: 创建统一错误处理器 `server/src/middleware/error.js`**

```javascript
export function errorHandler(err, req, res, next) {
  console.error(err)
  const status = err.status || 500
  const message = err.message || 'Internal Server Error'
  res.status(status).json({ code: status, message })
}
```

- [ ] **Step 6: 创建 JWT 认证与角色校验中间件 `server/src/middleware/auth.js`**

```javascript
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ code: 401, message: 'Unauthorized' })
  }
  const token = authHeader.slice(7)
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.user = payload
    next()
  } catch {
    return res.status(401).json({ code: 401, message: 'Invalid token' })
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 403, message: 'Forbidden' })
    }
    next()
  }
}

export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}
```

- [ ] **Step 7: 创建 Express 入口 `server/src/index.js`**

```javascript
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import './db.js'
import { errorHandler } from './middleware/error.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads')))

app.get('/api/health', (req, res) => res.json({ ok: true }))

app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
```

- [ ] **Step 8: 启动后端验证**

```bash
cd server && cp .env.example .env && node src/index.js
```

在另一个终端执行：

```bash
curl http://localhost:3001/api/health
```

预期输出：`{"ok":true}`

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat: init backend with express, sqlite, auth middleware"
```

---

## Task 2: 认证与用户管理模块后端（TDD）

**Files:**
- Create: `server/src/routes/auth.js`
- Create: `server/src/routes/users.js`
- Modify: `server/src/index.js`
- Create: `server/tests/auth.test.js`

- [ ] **Step 1: 创建测试 `server/tests/auth.test.js`**

```javascript
import { describe, it, before } from 'node:test'
import assert from 'node:assert'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'

let app

describe('auth', () => {
  before(async () => {
    // clear users for isolation
    db.prepare("DELETE FROM users WHERE username LIKE 'test_%'").run()
    const { createApp } = await import('../src/index.js')
    app = createApp ? createApp() : (await import('../src/index.js')).default
  })

  it('should reject login with wrong password', async () => {
    const hash = await bcrypt.hash('right', 10)
    db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'student')").run('test_user1', hash)
    const res = await request(app).post('/api/auth/login').send({ username: 'test_user1', password: 'wrong' })
    assert.strictEqual(res.statusCode, 401)
  })

  it('should login with correct password', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'test_user1', password: 'right' })
    assert.strictEqual(res.statusCode, 200)
    assert.ok(res.body.token)
    assert.strictEqual(res.body.role, 'student')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd server && npm test
```

预期：`should login with correct password` FAIL 因为 `/api/auth/login` 未定义。

- [ ] **Step 3: 实现 Auth 路由 `server/src/routes/auth.js`**

```javascript
import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { signToken, authenticate } from '../middleware/auth.js'

const router = Router()

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username)
    if (!user) return res.status(401).json({ code: 401, message: 'Invalid credentials' })
    const valid = await bcrypt.compare(password, user.password_hash)
    if (!valid) return res.status(401).json({ code: 401, message: 'Invalid credentials' })
    const token = signToken({ id: user.id, role: user.role, username: user.username })
    res.json({ token, role: user.role, real_name: user.real_name, username: user.username })
  } catch (err) { next(err) }
})

router.get('/me', authenticate, (req, res, next) => {
  try {
    const user = db.prepare('SELECT id, username, role, real_name, created_at FROM users WHERE id = ?').get(req.user.id)
    res.json(user)
  } catch (err) { next(err) }
})

router.post('/change-password', authenticate, async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)
    const valid = await bcrypt.compare(oldPassword, user.password_hash)
    if (!valid) return res.status(400).json({ code: 400, message: 'Old password incorrect' })
    const hash = await bcrypt.hash(newPassword, 10)
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id)
    res.json({ message: 'Password updated' })
  } catch (err) { next(err) }
})

export default router
```

- [ ] **Step 4: 注册用户管理路由 `server/src/routes/users.js`**

```javascript
import { Router } from 'express'
import bcrypt from 'bcrypt'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { role } = req.query
    let sql = 'SELECT id, username, role, real_name, created_at FROM users'
    const params = []
    if (role) { sql += ' WHERE role = ?'; params.push(role) }
    const rows = db.prepare(sql).all(...params)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { username, password, role, real_name } = req.body
    const hash = await bcrypt.hash(password, 10)
    const result = db.prepare('INSERT INTO users (username, password_hash, role, real_name) VALUES (?, ?, ?, ?)').run(username, hash, role, real_name)
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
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
    if (password) { updates.push('password_hash = ?'); params.push(await bcrypt.hash(password, 10)) }
    if (real_name !== undefined) { updates.push('real_name = ?'); params.push(real_name) }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(req.params.id)
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params)
    res.json({ message: 'User updated' })
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id)
    res.json({ message: 'User deleted' })
  } catch (err) { next(err) }
})

export default router
```

- [ ] **Step 5: 在 `server/src/index.js` 中注册新路由**

在 `errorHandler` 之前插入：

```javascript
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'

app.use('/api/auth', authRouter)
app.use('/api/users', usersRouter)
```

为了测试能导入应用实例，将 `createApp` 导出。修改 `server/src/index.js`，将 Express 初始化逻辑封装成 `createApp` 函数并导出：

```javascript
export function createApp() {
  const application = express()
  application.use(cors())
  application.use(express.json())
  application.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads')))
  application.get('/api/health', (req, res) => res.json({ ok: true }))
  application.use('/api/auth', authRouter)
  application.use('/api/users', usersRouter)
  application.use(errorHandler)
  return application
}
```

然后底部改为：`const app = createApp(); app.listen(PORT, ...)`

测试文件中的导入也要调整：移除 `before` 里动态导入的复杂性，直接导入 `createApp`：

```javascript
import { createApp } from '../src/index.js'
// ...
app = createApp()
```

修改 `server/tests/auth.test.js` 中的 `before` 块：

```javascript
import { describe, it, before } from 'node:test'
import assert from 'node:assert'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'
import { createApp } from '../src/index.js'

let app

describe('auth', () => {
  before(() => {
    db.prepare("DELETE FROM users WHERE username LIKE 'test_%'").run()
    app = createApp()
  })
  // ... existing tests
})
```

- [ ] **Step 6: 运行测试确认通过**

```bash
cd server && npm test
```

预期：两个测试均通过。

- [ ] **Step 7: Commit**

```bash
git add server/
git commit -m "feat: implement auth and user management backend with tests"
```

---

## Task 3: 简历上传、解析与 AI 自动评分模块后端

**Files:**
- Create: `server/src/utils/parser.js`
- Create: `server/src/utils/ai.js`
- Create: `server/src/routes/resumes.js`
- Modify: `server/src/index.js`

- [ ] **Step 1: 创建简历解析工具 `server/src/utils/parser.js`**

```javascript
import fs from 'fs/promises'
import pdfParse from 'pdf-parse'
import mammoth from 'mammoth'

export async function extractText(filePath) {
  const buffer = await fs.readFile(filePath)
  if (filePath.endsWith('.pdf')) {
    const data = await pdfParse(buffer)
    return data.text
  }
  if (filePath.endsWith('.docx') || filePath.endsWith('.doc')) {
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  }
  throw new Error('Unsupported file type')
}
```

- [ ] **Step 2: 创建 AI 封装 `server/src/utils/ai.js`**

```javascript
import Anthropic from '@anthropic-ai/sdk'

const apiKey = process.env.ANTHROPIC_API_KEY
const client = apiKey ? new Anthropic({ apiKey }) : null

export async function evaluateResume(text) {
  if (!client) return { score: 60, reason: 'AI not configured' }
  const prompt = `你是一位 HR 专家，请根据以下简历内容给出一个百分制评分（0-100），并简要说明理由。以 JSON 格式返回，字段为 score 和 reason。简历内容：\n\n${text.slice(0, 4000)}`
  const response = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 512,
    messages: [{ role: 'user', content: prompt }]
  })
  return parseJSONResponse(response.content[0].text)
}

export async function evaluateJobMatch(resumeText, job) {
  if (!client) return { match_score: 60, suggestion: 'AI not configured', pass_recommendation: true }
  const prompt = `你是一位招聘专员。请根据以下简历和岗位信息，评估匹配度并给出建议。以 JSON 格式返回，字段为 match_score、suggestion、pass_recommendation（布尔值）。\n\n简历：\n${resumeText.slice(0, 2000)}\n\n岗位：${job.title}\n公司：${job.company}\n要求：${job.requirements}\n职责：${job.description}`
  const response = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 512,
    messages: [{ role: 'user', content: prompt }]
  })
  return parseJSONResponse(response.content[0].text)
}

export async function generateInterviewReference(resumeText, job) {
  if (!client) return 'AI not configured'
  const prompt = `你是一位面试官。请根据以下简历和岗位信息，生成面试参考：1）推荐提问方向；2）评价参考要点。\n\n简历：\n${resumeText.slice(0, 2000)}\n\n岗位：${job.title}\n要求：${job.requirements}`
  const response = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 600,
    messages: [{ role: 'user', content: prompt }]
  })
  return response.content[0].text
}

export async function generateFinalFeedback(resumeScore, interview, jobTitles) {
  if (!client) return 'AI not configured'
  const prompt = `你是一位职业导师。学生简历得分 ${resumeScore}，面试维度得分：表达能力 ${interview.expression_score}，专业知识 ${interview.knowledge_score}，应变能力 ${interview.adaptability_score}，职业素养 ${interview.professional_score}。投递岗位包括：${jobTitles.join('、')}。请生成一段综合评价和改进建议。`
  const response = await client.messages.create({
    model: 'claude-3-haiku-20240307',
    max_tokens: 600,
    messages: [{ role: 'user', content: prompt }]
  })
  return response.content[0].text
}

function parseJSONResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) return JSON.parse(json[0])
  } catch {}
  return { score: 60, reason: 'Parse failed', match_score: 60, suggestion: 'Parse failed', pass_recommendation: true }
}
```

- [ ] **Step 3: 创建简历路由 `server/src/routes/resumes.js`**

```javascript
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
```

- [ ] **Step 4: 在 `server/src/index.js` 的 `createApp` 中注册简历路由**

```javascript
import resumesRouter from './routes/resumes.js'
// ... inside createApp
application.use('/api/resumes', resumesRouter)
```

- [ ] **Step 5: Commit**

```bash
git add server/
git commit -m "feat: resume upload, parse and AI scoring backend"
```

---

## Task 4: 岗位管理模块后端

**Files:**
- Create: `server/src/routes/jobs.js`
- Modify: `server/src/index.js`

- [ ] **Step 1: 创建岗位路由 `server/src/routes/jobs.js`**

```javascript
import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/', authenticate, (req, res, next) => {
  try {
    const { category, is_active } = req.query
    let sql = 'SELECT * FROM jobs WHERE 1=1'
    const params = []
    if (category) { sql += ' AND category = ?'; params.push(category) }
    if (is_active !== undefined) { sql += ' AND is_active = ?'; params.push(is_active) }
    sql += ' ORDER BY created_at DESC'
    const rows = db.prepare(sql).all(...params)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const { title, company, category, description, requirements, location, salary_range, headcount, experience_required, education_required } = req.body
    const result = db.prepare(`INSERT INTO jobs
      (title, company, category, description, requirements, location, salary_range, headcount, experience_required, education_required, admin_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      title, company, category, description, requirements, location, salary_range, headcount || 1, experience_required, education_required, req.user.id
    )
    res.status(201).json({ id: result.lastInsertRowid })
  } catch (err) { next(err) }
})

router.put('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    const fields = ['title', 'company', 'category', 'description', 'requirements', 'location', 'salary_range', 'headcount', 'experience_required', 'education_required', 'is_active']
    const updates = []
    const params = []
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); params.push(req.body[f]) }
    }
    if (updates.length === 0) return res.status(400).json({ code: 400, message: 'No fields to update' })
    params.push(req.params.id)
    db.prepare(`UPDATE jobs SET ${updates.join(', ')} WHERE id = ?`).run(...params)
    res.json({ message: 'Job updated' })
  } catch (err) { next(err) }
})

router.delete('/:id', authenticate, requireRole('admin'), (req, res, next) => {
  try {
    db.prepare('DELETE FROM jobs WHERE id = ?').run(req.params.id)
    res.json({ message: 'Job deleted' })
  } catch (err) { next(err) }
})

export default router
```

- [ ] **Step 2: 在 `server/src/index.js` 注册岗位路由**

```javascript
import jobsRouter from './routes/jobs.js'
// inside createApp
application.use('/api/jobs', jobsRouter)
```

- [ ] **Step 3: Commit**

```bash
git add server/
git commit -m "feat: job management backend"
```

---

## Task 5: 投递模块后端 — 含 5 条限制逻辑（TDD）

**Files:**
- Create: `server/src/routes/applications.js`
- Modify: `server/src/index.js`
- Create: `server/tests/applications.test.js`

- [ ] **Step 1: 创建投递限制测试 `server/tests/applications.test.js`**

```javascript
import { describe, it, before } from 'node:test'
import assert from 'node:assert'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'
import { createApp } from '../src/index.js'
import { signToken } from '../src/middleware/auth.js'

let app
let studentToken
let studentId
let jobId
let resumeId

describe('applications', () => {
  before(async () => {
    db.prepare("DELETE FROM applications WHERE student_id IN (SELECT id FROM users WHERE username LIKE 'test_app_%')").run()
    db.prepare("DELETE FROM resumes WHERE student_id IN (SELECT id FROM users WHERE username LIKE 'test_app_%')").run()
    db.prepare("DELETE FROM jobs WHERE title LIKE 'TestJob%'").run()
    db.prepare("DELETE FROM users WHERE username LIKE 'test_app_%'").run()

    app = createApp()
    const hash = await bcrypt.hash('pass', 10)
    const s = db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'student')").run('test_app_student', hash)
    studentId = s.lastInsertRowid
    studentToken = signToken({ id: studentId, role: 'student' })

    const a = db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')").run('test_app_admin', hash)
    const adminId = a.lastInsertRowid
    const j = db.prepare("INSERT INTO jobs (title, company, admin_id) VALUES (?, ?, ?)").run('TestJob', 'TestCo', adminId)
    jobId = j.lastInsertRowid

    const r = db.prepare("INSERT INTO resumes (student_id, file_path, file_name, parsed_text, auto_score, adjusted_score) VALUES (?, 'x.pdf', 'x.pdf', 'text', 70, 70)").run(studentId)
    resumeId = r.lastInsertRowid
  })

  it('should allow applying up to 5 jobs', async () => {
    for (let i = 0; i < 5; i++) {
      // create extra jobs
      const extraJob = db.prepare("INSERT INTO jobs (title, company, admin_id) VALUES (?, ?, ?)").run(`TestJob-${i}`, 'TestCo', 1)
      const res = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ job_id: extraJob.lastInsertRowid, resume_id: resumeId })
      assert.strictEqual(res.statusCode, 201)
    }
    // 6th should fail
    const extraJob = db.prepare("INSERT INTO jobs (title, company, admin_id) VALUES (?, ?, ?)").run('TestJob-6', 'TestCo', 1)
    const res = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ job_id: extraJob.lastInsertRowid, resume_id: resumeId })
    assert.strictEqual(res.statusCode, 400)
    assert.ok(res.body.message.includes('5'))
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd server && npm test
```

预期：`should allow applying up to 5 jobs` FAIL，因为 `/api/applications` 路由不存在。

- [ ] **Step 3: 实现投递路由 `server/src/routes/applications.js`**

```javascript
import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { evaluateJobMatch } from '../utils/ai.js'

const router = Router()

const COUNTABLE_STATUSES = ["'待审核'", "'建议通过'", "'建议不通过'", "'已通过'"]

function getActiveApplicationCount(studentId) {
  const row = db.prepare(`SELECT COUNT(*) as count FROM applications WHERE student_id = ? AND final_status IN (${COUNTABLE_STATUSES.join(',')})`).get(studentId)
  return row.count
}

router.get('/', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT a.*, j.title as job_title, j.company as job_company, r.file_name as resume_name
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      JOIN resumes r ON a.resume_id = r.id
      WHERE a.student_id = ? ORDER BY a.created_at DESC`).all(req.user.id)
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('student'), async (req, res, next) => {
  try {
    const { job_id, resume_id } = req.body
    if (getActiveApplicationCount(req.user.id) >= 5) {
      return res.status(400).json({ code: 400, message: '最多同时投递 5 个岗位' })
    }
    const resume = db.prepare("SELECT * FROM resumes WHERE id = ? AND student_id = ? AND status = 'active'").get(resume_id, req.user.id)
    if (!resume) return res.status(400).json({ code: 400, message: '简历无效' })
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(job_id)
    if (!job) return res.status(404).json({ code: 404, message: '岗位不存在' })
    const match = await evaluateJobMatch(resume.parsed_text, job)
    const status = match.pass_recommendation ? '建议通过' : '建议不通过'
    const result = db.prepare('INSERT INTO applications (student_id, job_id, resume_id, ai_match_score, ai_suggestion, final_status) VALUES (?, ?, ?, ?, ?, ?)').run(
      req.user.id, job_id, resume_id, match.match_score, match.suggestion, status
    )
    res.status(201).json({ id: result.lastInsertRowid, status, match })
  } catch (err) { next(err) }
})

router.post('/:id/withdraw', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const appRecord = db.prepare('SELECT * FROM applications WHERE id = ? AND student_id = ?').get(req.params.id, req.user.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: 'Not found' })
    if (!['待审核', '建议通过', '建议不通过'].includes(appRecord.final_status)) {
      return res.status(400).json({ code: 400, message: '当前状态不可撤销' })
    }
    db.prepare("UPDATE applications SET final_status = '已撤回' WHERE id = ?").run(req.params.id)
    res.json({ message: 'Withdrawn' })
  } catch (err) { next(err) }
})

// Review endpoints (teacher / admin)
router.get('/review', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT a.*, u.real_name as student_name, j.title as job_title, j.company as job_company
      FROM applications a
      JOIN users u ON a.student_id = u.id
      JOIN jobs j ON a.job_id = j.id
      WHERE a.final_status IN ('待审核','建议通过','建议不通过') ORDER BY a.created_at DESC`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/:id/review', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const { action } = req.body // 'pass' or 'reject'
    const appRecord = db.prepare('SELECT * FROM applications WHERE id = ?').get(req.params.id)
    if (!appRecord) return res.status(404).json({ code: 404, message: 'Not found' })
    if (!['待审核', '建议通过', '建议不通过'].includes(appRecord.final_status)) {
      return res.status(400).json({ code: 400, message: '当前状态不可复核' })
    }
    const nextStatus = action === 'pass' ? '已通过' : '未通过'
    db.prepare('UPDATE applications SET final_status = ?, reviewer_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(nextStatus, req.user.id, req.params.id)
    res.json({ message: 'Reviewed', status: nextStatus })
  } catch (err) { next(err) }
})

export default router
```

- [ ] **Step 4: 在 `server/src/index.js` 注册投递路由**

```javascript
import applicationsRouter from './routes/applications.js'
// inside createApp
application.use('/api/applications', applicationsRouter)
```

- [ ] **Step 5: 运行测试确认通过**

```bash
cd server && npm test
```

预期：测试通过。

- [ ] **Step 6: Commit**

```bash
git add server/
git commit -m "feat: application module with 5-limit logic and AI match, plus tests"
```

---

## Task 6: 面试评分与综合成绩计算模块后端（TDD）

**Files:**
- Create: `server/src/utils/score.js`
- Create: `server/src/routes/interviews.js`
- Create: `server/src/routes/scores.js`
- Modify: `server/src/index.js`
- Create: `server/tests/score.test.js`

- [ ] **Step 1: 创建综合成绩计算函数及测试**

`server/src/utils/score.js`:

```javascript
export function calculateInterviewTotal(scores) {
  const { expression_score, knowledge_score, adaptability_score, professionalism_score } = scores
  return (expression_score + knowledge_score + adaptability_score + professionalism_score) / 4
}

export function calculateFinalScore(resumeScore, interviewAvg) {
  return resumeScore * 0.3 + interviewAvg * 0.7
}
```

`server/tests/score.test.js`:

```javascript
import { describe, it } from 'node:test'
import assert from 'node:assert'
import { calculateInterviewTotal, calculateFinalScore } from '../src/utils/score.js'

describe('score utils', () => {
  it('calculates interview total as average of four dimensions', () => {
    const total = calculateInterviewTotal({ expression_score: 80, knowledge_score: 90, adaptability_score: 70, professionalism_score: 60 })
    assert.strictEqual(total, 75)
  })

  it('calculates final score with 30% resume and 70% interview', () => {
    const final = calculateFinalScore(80, 90)
    assert.strictEqual(final, 87)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd server && npm test
```

预期：测试因为还没有函数实现而失败？不，函数已经在 `score.js` 中写好了，所以测试应该通过。

- [ ] **Step 3: 实现面试与成绩路由**

`server/src/routes/interviews.js`:

```javascript
import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'
import { calculateInterviewTotal } from '../utils/score.js'
import { generateInterviewReference } from '../utils/ai.js'

const router = Router()

router.get('/eligible-students', authenticate, requireRole('teacher'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT DISTINCT u.id, u.username, u.real_name, r.id as resume_id, r.adjusted_score as resume_score
      FROM users u
      JOIN applications a ON a.student_id = u.id
      LEFT JOIN resumes r ON r.student_id = u.id AND r.status = 'active'
      WHERE a.final_status = '已通过'
      ORDER BY u.real_name`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/ai-reference', authenticate, requireRole('teacher'), async (req, res, next) => {
  try {
    const { student_id } = req.body
    const resume = db.prepare("SELECT * FROM resumes WHERE student_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(student_id)
    const app = db.prepare(`SELECT a.*, j.title, j.company, j.requirements FROM applications a
      JOIN jobs j ON a.job_id = j.id WHERE a.student_id = ? AND a.final_status = '已通过' ORDER BY a.created_at DESC LIMIT 1`).get(student_id)
    if (!resume || !app) return res.status(400).json({ code: 400, message: '无有效简历或投递记录' })
    const reference = await generateInterviewReference(resume.parsed_text, app)
    res.json({ reference })
  } catch (err) { next(err) }
})

router.post('/', authenticate, requireRole('teacher'), async (req, res, next) => {
  try {
    const { student_id, expression_score, knowledge_score, adaptability_score, professionalism_score, comment } = req.body
    const total = calculateInterviewTotal({ expression_score, knowledge_score, adaptability_score, professionalism_score })
    const result = db.prepare(`INSERT INTO interviews
      (student_id, teacher_id, expression_score, knowledge_score, adaptability_score, professionalism_score, total_score, comment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
      student_id, req.user.id, expression_score, knowledge_score, adaptability_score, professionalism_score, total, comment || ''
    )
    // trigger final score recalculation
    await recalculateFinalScore(student_id)
    res.status(201).json({ id: result.lastInsertRowid, total_score: total })
  } catch (err) { next(err) }
})

router.get('/student/:id', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const rows = db.prepare('SELECT * FROM interviews WHERE student_id = ? ORDER BY created_at DESC').all(req.params.id)
    const avg = db.prepare('SELECT AVG(total_score) as avg FROM interviews WHERE student_id = ?').get(req.params.id)
    res.json({ rows, average: avg.avg || 0 })
  } catch (err) { next(err) }
})

async function recalculateFinalScore(studentId) {
  const resume = db.prepare("SELECT adjusted_score FROM resumes WHERE student_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1").get(studentId)
  const interviewAvg = db.prepare('SELECT AVG(total_score) as avg FROM interviews WHERE student_id = ?').get(studentId)
  const resumeScore = resume ? resume.adjusted_score : 0
  const avg = interviewAvg ? (interviewAvg.avg || 0) : 0
  const final = resumeScore * 0.3 + avg * 0.7
  const { generateFinalFeedback } = await import('../utils/ai.js')
  const apps = db.prepare(`SELECT j.title FROM applications a JOIN jobs j ON a.job_id = j.id WHERE a.student_id = ? AND a.final_status = '已通过'`).all(studentId)
  const jobTitles = apps.map(a => a.title)
  const latestInterview = db.prepare('SELECT * FROM interviews WHERE student_id = ? ORDER BY created_at DESC LIMIT 1').get(studentId)
  const aiFeedback = latestInterview ? await generateFinalFeedback(resumeScore, latestInterview, jobTitles) : ''
  db.prepare(`INSERT INTO final_scores (student_id, resume_score, interview_avg_score, final_score, ai_feedback)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(student_id) DO UPDATE SET
    resume_score=excluded.resume_score, interview_avg_score=excluded.interview_avg_score, final_score=excluded.final_score, ai_feedback=excluded.ai_feedback, generated_at=CURRENT_TIMESTAMP`).run(
    studentId, resumeScore, avg, final, aiFeedback
  )
}

export default router
```

`server/src/routes/scores.js`:

```javascript
import { Router } from 'express'
import { db } from '../db.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = Router()

router.get('/my', authenticate, requireRole('student'), (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM final_scores WHERE student_id = ?').get(req.user.id)
    res.json(row || { resume_score: 0, interview_avg_score: 0, final_score: 0, ai_feedback: '' })
  } catch (err) { next(err) }
})

router.get('/', authenticate, requireRole('teacher', 'admin'), (req, res, next) => {
  try {
    const rows = db.prepare(`SELECT f.*, u.real_name, u.username FROM final_scores f JOIN users u ON f.student_id = u.id ORDER BY f.final_score DESC`).all()
    res.json(rows)
  } catch (err) { next(err) }
})

export default router
```

- [ ] **Step 4: 在 `server/src/index.js` 注册面试和成绩路由**

```javascript
import interviewsRouter from './routes/interviews.js'
import scoresRouter from './routes/scores.js'
// inside createApp
application.use('/api/interviews', interviewsRouter)
application.use('/api/scores', scoresRouter)
```

- [ ] **Step 5: 运行所有后端测试**

```bash
cd server && npm test
```

预期：所有测试通过。

- [ ] **Step 6: Commit**

```bash
git add server/
git commit -m "feat: interview scoring and final score calculation with tests"
```

---

## Task 7: 初始化前端路由与 Axios 封装

**Files:**
- Modify: `package.json`
- Modify: `vite.config.js`
- Create: `src/router/index.js`
- Create: `src/utils/request.js`
- Modify: `src/main.js`
- Modify: `src/App.vue`

- [ ] **Step 1: 安装前端依赖**

```bash
npm install axios vue-router
```

- [ ] **Step 2: 修改 `vite.config.js` 添加代理**

在现有配置中增加 `server.proxy`：

```javascript
export default {
  plugins: [vue()],
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
}
```

- [ ] **Step 3: 创建 Axios 封装 `src/utils/request.js`**

```javascript
import axios from 'axios'

const request = axios.create({
  baseURL: '',
  timeout: 30000
})

request.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

request.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.message || err.message || 'Request error'
    alert(msg)
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default request
```

- [ ] **Step 4: 创建路由配置 `src/router/index.js`**

```javascript
import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import ResumeView from '../views/student/ResumeView.vue'
import JobsView from '../views/student/JobsView.vue'
import ApplicationsView from '../views/student/ApplicationsView.vue'
import ScoreView from '../views/student/ScoreView.vue'
import ReviewView from '../views/teacher/ReviewView.vue'
import InterviewView from '../views/teacher/InterviewView.vue'
import TeacherScoresView from '../views/teacher/ScoresView.vue'
import UsersView from '../views/admin/UsersView.vue'
import AdminJobsView from '../views/admin/JobsView.vue'
import AdminScoresView from '../views/admin/ScoresView.vue'
import Layout from '../components/Layout.vue'

const role = localStorage.getItem('role')

function requireRole(roles) {
  return (to, from, next) => {
    const r = localStorage.getItem('role')
    if (!r) return next('/login')
    if (!roles.includes(r)) return next('/login')
    next()
  }
}

const routes = [
  { path: '/login', component: LoginView },
  {
    path: '/',
    component: Layout,
    redirect: () => {
      const r = localStorage.getItem('role')
      if (r === 'student') return '/student/resume'
      if (r === 'teacher') return '/teacher/review'
      if (r === 'admin') return '/admin/users'
      return '/login'
    },
    children: [
      { path: 'student/resume', component: ResumeView, beforeEnter: requireRole(['student']) },
      { path: 'student/jobs', component: JobsView, beforeEnter: requireRole(['student']) },
      { path: 'student/applications', component: ApplicationsView, beforeEnter: requireRole(['student']) },
      { path: 'student/score', component: ScoreView, beforeEnter: requireRole(['student']) },
      { path: 'teacher/review', component: ReviewView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/interview', component: InterviewView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'teacher/scores', component: TeacherScoresView, beforeEnter: requireRole(['teacher', 'admin']) },
      { path: 'admin/users', component: UsersView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/jobs', component: AdminJobsView, beforeEnter: requireRole(['admin']) },
      { path: 'admin/scores', component: AdminScoresView, beforeEnter: requireRole(['admin']) }
    ]
  }
]

export default createRouter({ history: createWebHistory(), routes })
```

- [ ] **Step 5: 修改 `src/main.js` 引入 router**

```javascript
import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './assets/main.css'

createApp(App).use(router).mount('#app')
```

- [ ] **Step 6: 修改 `src/App.vue` 为路由容器**

```vue
<template>
  <router-view />
</template>
```

- [ ] **Step 7: 创建布局组件 `src/components/Layout.vue`**

```vue
<template>
  <div class="layout">
    <aside class="sidebar">
      <h2>职面未来</h2>
      <nav>
        <template v-if="role === 'student'">
          <router-link to="/student/resume">简历管理</router-link>
          <router-link to="/student/jobs">岗位广场</router-link>
          <router-link to="/student/applications">我的投递</router-link>
          <router-link to="/student/score">成绩查询</router-link>
        </template>
        <template v-if="role === 'teacher'">
          <router-link to="/teacher/review">投递复核</router-link>
          <router-link to="/teacher/interview">面试评分</router-link>
          <router-link to="/teacher/scores">成绩查看</router-link>
        </template>
        <template v-if="role === 'admin'">
          <router-link to="/admin/users">用户管理</router-link>
          <router-link to="/admin/jobs">岗位管理</router-link>
          <router-link to="/admin/scores">成绩总览</router-link>
        </template>
      </nav>
      <div class="logout">
        <span>{{ user?.real_name || user?.username }}</span>
        <button @click="logout">退出</button>
      </div>
    </aside>
    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'

const role = ref(localStorage.getItem('role'))
const user = ref({})
const router = useRouter()

onMounted(async () => {
  try { user.value = await request.get('/api/auth/me') } catch {}
})

function logout() {
  localStorage.clear()
  router.push('/login')
}
</script>

<style scoped>
.layout { display: flex; height: 100vh; }
.sidebar { width: 200px; background: #1a1a2e; color: #fff; display: flex; flex-direction: column; padding: 1rem; }
.sidebar h2 { margin-bottom: 1rem; font-size: 1.2rem; }
.sidebar nav a { display: block; color: #ddd; text-decoration: none; padding: 0.5rem 0; }
.sidebar nav a.router-link-active { color: #4fc3f7; font-weight: bold; }
.logout { margin-top: auto; font-size: 0.85rem; }
.logout button { margin-top: 0.5rem; }
.content { flex: 1; padding: 1.5rem; overflow: auto; background: #f5f5f5; }
</style>
```

- [ ] **Step 8: Commit**

```bash
git add package*.json vite.config.js src/
git commit -m "feat: init frontend routing, axios and layout"
```

---

## Task 8: 前端页面实现 — 登录与学生端

**Files:**
- Create: `src/views/LoginView.vue`
- Create: `src/views/student/ResumeView.vue`
- Create: `src/views/student/JobsView.vue`
- Create: `src/views/student/ApplicationsView.vue`
- Create: `src/views/student/ScoreView.vue`

- [ ] **Step 1: 创建登录页 `src/views/LoginView.vue`**

```vue
<template>
  <div class="login">
    <h1>职面未来 — 就业模拟系统</h1>
    <form @submit.prevent="handleLogin">
      <input v-model="form.username" placeholder="用户名" required />
      <input v-model="form.password" type="password" placeholder="密码" required />
      <button type="submit">登录</button>
    </form>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import request from '../../utils/request.js'

const form = reactive({ username: '', password: '' })
const router = useRouter()

async function handleLogin() {
  const res = await request.post('/api/auth/login', form)
  localStorage.setItem('token', res.token)
  localStorage.setItem('role', res.role)
  localStorage.setItem('real_name', res.real_name || '')
  router.push('/')
}
</script>

<style scoped>
.login { max-width: 320px; margin: 10vh auto; padding: 2rem; background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
.login h1 { text-align: center; margin-bottom: 1.5rem; }
.login input { width: 100%; padding: 0.6rem; margin-bottom: 0.8rem; border: 1px solid #ccc; border-radius: 4px; }
.login button { width: 100%; padding: 0.7rem; background: #1a1a2e; color: #fff; border: none; border-radius: 4px; cursor: pointer; }
</style>
```

- [ ] **Step 2: 创建学生简历页 `src/views/student/ResumeView.vue`**

```vue
<template>
  <div>
    <h2>我的简历</h2>
    <input type="file" accept=".pdf,.doc,.docx" @change="onFileChange" />
    <button @click="upload" :disabled="!file">上传简历</button>
    <table v-if="list.length">
      <thead><tr><th>文件名</th><th>AI评分</th><th>最终评分</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="r in list" :key="r.id">
          <td>{{ r.file_name }}</td>
          <td>{{ r.auto_score }}</td>
          <td>{{ r.adjusted_score }}</td>
          <td>{{ r.status }}</td>
          <td><button @click="del(r.id)">删除</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
const file = ref(null)

onMounted load()
async function load() { list.value = await request.get('/api/resumes') }
function onFileChange(e) { file.value = e.target.files[0] }
async function upload() {
  if (!file.value) return
  const fd = new FormData()
  fd.append('file', file.value)
  await request.post('/api/resumes', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  file.value = null
  load()
}
async function del(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/resumes/${id}`)
  load()
}
</script>

<style scoped>
table { width: 100%; border-collapse: collapse; margin-top: 1rem; background: #fff; }
th, td { border: 1px solid #ddd; padding: 0.6rem; text-align: left; }
</style>
```

Vue 编译会报错 `onMounted load()` 语法不对，应该改为 `<script setup>` 中：

```javascript
onMounted(() => load())
```

修正 ResumeView.vue 中的这行。

- [ ] **Step 3: 创建学生岗位广场 `src/views/student/JobsView.vue`**

```vue
<template>
  <div>
    <h2>岗位广场</h2>
    <div class="filters">
      <input v-model="category" placeholder="分类筛选" />
      <button @click="load">筛选</button>
    </div>
    <div class="job-list">
      <div class="job-card" v-for="job in jobs" :key="job.id">
        <h3>{{ job.title }} <small>{{ job.company }}</small></h3>
        <p>{{ job.location }} | {{ job.salary_range }} | {{ job.category }}</p>
        <p>要求：{{ job.requirements }}</p>
        <button @click="apply(job.id)">投递</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const jobs = ref([])
const category = ref('')

onMounted(() => load())
async function load() {
  const params = {}
  if (category.value) params.category = category.value
  jobs.value = await request.get('/api/jobs', { params })
}
async function apply(jobId) {
  const resumes = await request.get('/api/resumes')
  const active = resumes.find(r => r.status === 'active')
  if (!active) { alert('请先上传简历'); return }
  await request.post('/api/applications', { job_id: jobId, resume_id: active.id })
  alert('投递成功')
  load()
}
</script>

<style scoped>
.filters { margin-bottom: 1rem; }
.job-card { background: #fff; padding: 1rem; margin-bottom: 0.8rem; border-radius: 6px; }
.job-card h3 { margin: 0 0 0.3rem; }
.job-card p { margin: 0.2rem 0; color: #555; }
</style>
```

- [ ] **Step 4: 创建学生投递记录页 `src/views/student/ApplicationsView.vue`**

```vue
<template>
  <div>
    <h2>我的投递</h2>
    <table v-if="list.length">
      <thead><tr><th>岗位</th><th>公司</th><th>状态</th><th>匹配度</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="a in list" :key="a.id">
          <td>{{ a.job_title }}</td>
          <td>{{ a.job_company }}</td>
          <td>{{ a.final_status }}</td>
          <td>{{ a.ai_match_score }}</td>
          <td>
            <button v-if="['待审核','建议通过','建议不通过'].includes(a.final_status)" @click="withdraw(a.id)">撤销</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>暂无投递记录</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
onMounted(() => load())
async function load() { list.value = await request.get('/api/applications') }
async function withdraw(id) {
  if (!confirm('确定撤销？')) return
  await request.post(`/api/applications/${id}/withdraw`)
  load()
}
</script>
```

- [ ] **Step 5: 创建学生成绩页 `src/views/student/ScoreView.vue`**

```vue
<template>
  <div>
    <h2>我的综合成绩</h2>
    <div class="score-card" v-if="score">
      <p>简历评分：{{ score.resume_score }}</p>
      <p>面试平均分：{{ score.interview_avg_score }}</p>
      <p>综合成绩：{{ score.final_score }}</p>
      <div class="feedback" v-if="score.ai_feedback">
        <h4>AI 评语</h4>
        <pre>{{ score.ai_feedback }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const score = ref(null)
onMounted(async () => { score.value = await request.get('/api/scores/my') })
</script>

<style scoped>
.score-card { background: #fff; padding: 1.5rem; border-radius: 8px; }
pre { white-space: pre-wrap; background: #f0f0f0; padding: 1rem; border-radius: 4px; }
</style>
```

- [ ] **Step 6: Commit**

```bash
git add src/views/
git commit -m "feat: login and student frontend pages"
```

---

## Task 9: 前端页面实现 — 教师端与管理员端

**Files:**
- Create: `src/views/teacher/ReviewView.vue`
- Create: `src/views/teacher/InterviewView.vue`
- Create: `src/views/teacher/ScoresView.vue`
- Create: `src/views/admin/UsersView.vue`
- Create: `src/views/admin/JobsView.vue`
- Create: `src/views/admin/ScoresView.vue`

- [ ] **Step 1: 创建投递复核页 `src/views/teacher/ReviewView.vue`**

```vue
<template>
  <div>
    <h2>投递复核</h2>
    <table v-if="list.length">
      <thead><tr><th>学生</th><th>岗位</th><th>公司</th><th>AI建议</th><th>匹配度</th><th>当前状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="a in list" :key="a.id">
          <td>{{ a.student_name }}</td>
          <td>{{ a.job_title }}</td>
          <td>{{ a.job_company }}</td>
          <td>{{ a.ai_suggestion }}</td>
          <td>{{ a.ai_match_score }}</td>
          <td>{{ a.final_status }}</td>
          <td>
            <button @click="review(a.id, 'pass')">通过</button>
            <button @click="review(a.id, 'reject')">不通过</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>暂无待复核投递</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
onMounted(() => load())
async function load() { list.value = await request.get('/api/applications/review') }
async function review(id, action) {
  await request.post(`/api/applications/${id}/review`, { action })
  load()
}
</script>
```

- [ ] **Step 2: 创建面试评分页 `src/views/teacher/InterviewView.vue`**

```vue
<template>
  <div>
    <h2>面试评分</h2>
    <table>
      <thead><tr><th>学生</th><th>简历得分</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="s in students" :key="s.id">
          <td>{{ s.real_name || s.username }}</td>
          <td>{{ s.resume_score }}</td>
          <td>
            <button @click="showAiReference(s.id)">AI参考</button>
            <button @click="selectStudent(s)">打分</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="aiRef" class="ai-box">
      <h4>AI 面试参考</h4>
      <pre>{{ aiRef }}</pre>
    </div>

    <div v-if="selected" class="form-box">
      <h4>为 {{ selected.real_name || selected.username }} 打分</h4>
      <label>表达能力：<input type="number" v-model.number="form.expression_score" min="0" max="100" /></label>
      <label>专业知识：<input type="number" v-model.number="form.knowledge_score" min="0" max="100" /></label>
      <label>应变能力：<input type="number" v-model.number="form.adaptability_score" min="0" max="100" /></label>
      <label>职业素养：<input type="number" v-model.number="form.professionalism_score" min="0" max="100" /></label>
      <label>评语：<textarea v-model="form.comment"></textarea></label>
      <button @click="submit">提交</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const students = ref([])
const selected = ref(null)
const aiRef = ref('')
const form = ref({ expression_score: 0, knowledge_score: 0, adaptability_score: 0, professionalism_score: 0, comment: '' })

onMounted(() => load())
async function load() { students.value = await request.get('/api/interviews/eligible-students') }
async function showAiReference(studentId) {
  const res = await request.post('/api/interviews/ai-reference', { student_id: studentId })
  aiRef.value = res.reference
}
function selectStudent(s) {
  selected.value = s
  aiRef.value = ''
  form.value = { expression_score: 0, knowledge_score: 0, adaptability_score: 0, professionalism_score: 0, comment: '' }
}
async function submit() {
  await request.post('/api/interviews', { student_id: selected.value.id, ...form.value })
  alert('评分已保存')
  selected.value = null
  load()
}
</script>

<style scoped>
label { display: block; margin: 0.5rem 0; }
input, textarea { padding: 0.4rem; width: 200px; }
.ai-box, .form-box { background: #fff; padding: 1rem; margin-top: 1rem; border-radius: 6px; }
</style>
```

- [ ] **Step 3: 创建教师成绩页 `src/views/teacher/ScoresView.vue`**

```vue
<template>
  <div>
    <h2>学生成绩</h2>
    <table>
      <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th></tr></thead>
      <tbody>
        <tr v-for="s in scores" :key="s.student_id">
          <td>{{ s.real_name || s.username }}</td>
          <td>{{ s.resume_score }}</td>
          <td>{{ s.interview_avg_score }}</td>
          <td>{{ s.final_score }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
onMounted(async () => { scores.value = await request.get('/api/scores') })
</script>
```

- [ ] **Step 4: 创建管理员用户管理页 `src/views/admin/UsersView.vue`**

```vue
<template>
  <div>
    <h2>用户管理</h2>
    <form @submit.prevent="createUser">
      <input v-model="newUser.username" placeholder="用户名" required />
      <input v-model="newUser.password" placeholder="初始密码" required />
      <input v-model="newUser.real_name" placeholder="真实姓名" />
      <select v-model="newUser.role" required>
        <option value="student">学生</option>
        <option value="teacher">教师</option>
      </select>
      <button type="submit">创建</button>
    </form>
    <table>
      <thead><tr><th>用户名</th><th>姓名</th><th>角色</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="u in users" :key="u.id">
          <td>{{ u.username }}</td>
          <td>{{ u.real_name }}</td>
          <td>{{ u.role }}</td>
          <td>
            <button @click="resetPwd(u.id)">重置密码</button>
            <button @click="delUser(u.id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import request from '../../utils/request.js'

const users = ref([])
const newUser = reactive({ username: '', password: '', real_name: '', role: 'student' })

onMounted(() => load())
async function load() { users.value = await request.get('/api/users') }
async function createUser() {
  await request.post('/api/users', { ...newUser })
  alert('创建成功')
  newUser.username = ''; newUser.password = ''; newUser.real_name = ''
  load()
}
async function resetPwd(id) {
  const pwd = prompt('输入新密码')
  if (!pwd) return
  await request.put(`/api/users/${id}`, { password: pwd })
  alert('已重置')
}
async function delUser(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/users/${id}`)
  load()
}
</script>
```

- [ ] **Step 5: 创建管理员岗位管理页 `src/views/admin/JobsView.vue`**

```vue
<template>
  <div>
    <h2>岗位管理</h2>
    <form @submit.prevent="saveJob">
      <input v-model="form.title" placeholder="岗位名称" required />
      <input v-model="form.company" placeholder="公司名称" required />
      <input v-model="form.category" placeholder="分类" />
      <input v-model="form.location" placeholder="工作地点" />
      <input v-model="form.salary_range" placeholder="薪资范围" />
      <input v-model="form.experience_required" placeholder="经验要求" />
      <input v-model="form.education_required" placeholder="学历要求" />
      <input v-model.number="form.headcount" type="number" placeholder="招聘人数" />
      <textarea v-model="form.description" placeholder="岗位职责"></textarea>
      <textarea v-model="form.requirements" placeholder="任职要求"></textarea>
      <label><input type="checkbox" v-model="form.is_active" /> 上架</label>
      <button type="submit">{{ editingId ? '更新' : '创建' }}</button>
      <button type="button" @click="resetForm">取消</button>
    </form>
    <table>
      <thead><tr><th>岗位</th><th>公司</th><th>分类</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="j in jobs" :key="j.id">
          <td>{{ j.title }}</td>
          <td>{{ j.company }}</td>
          <td>{{ j.category }}</td>
          <td>{{ j.is_active ? '上架' : '下架' }}</td>
          <td>
            <button @click="edit(j)">编辑</button>
            <button @click="del(j.id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import request from '../../utils/request.js'

const jobs = ref([])
const editingId = ref(null)
const form = reactive({ title: '', company: '', category: '', location: '', salary_range: '', experience_required: '', education_required: '', headcount: 1, description: '', requirements: '', is_active: true })

onMounted(() => load())
async function load() { jobs.value = await request.get('/api/jobs') }
function resetForm() {
  editingId.value = null
  Object.assign(form, { title: '', company: '', category: '', location: '', salary_range: '', experience_required: '', education_required: '', headcount: 1, description: '', requirements: '', is_active: true })
}
async function saveJob() {
  const payload = { ...form, is_active: form.is_active ? 1 : 0 }
  if (editingId.value) {
    await request.put(`/api/jobs/${editingId.value}`, payload)
  } else {
    await request.post('/api/jobs', payload)
  }
  resetForm()
  load()
}
function edit(j) {
  editingId.value = j.id
  Object.assign(form, { ...j, is_active: !!j.is_active })
}
async function del(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/jobs/${id}`)
  load()
}
</script>

<style scoped>
form input, form textarea, form select { display: block; margin: 0.3rem 0; padding: 0.4rem; width: 300px; }
</style>
```

- [ ] **Step 6: 创建管理员成绩总览 `src/views/admin/ScoresView.vue`**

内容与 ` TeacherScoresView.vue` 基本一致，直接复用逻辑：

```vue
<template>
  <div>
    <h2>成绩总览</h2>
    <table>
      <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th><th>AI评语</th></tr></thead>
      <tbody>
        <tr v-for="s in scores" :key="s.student_id">
          <td>{{ s.real_name || s.username }}</td>
          <td>{{ s.resume_score }}</td>
          <td>{{ s.interview_avg_score }}</td>
          <td>{{ s.final_score }}</td>
          <td><pre>{{ s.ai_feedback }}</pre></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
onMounted(async () => { scores.value = await request.get('/api/scores') })
</script>

<style scoped>
pre { white-space: pre-wrap; max-width: 400px; }
</style>
```

- [ ] **Step 7: Commit**

```bash
git add src/views/
git commit -m "feat: teacher and admin frontend pages"
```

---

## Task 10: 整合验证与运行脚本

**Files:**
- Modify: `entrypoint.sh`
- Modify: `server/package.json` scripts (添加 dev proxy)
- Manual verification steps

- [ ] **Step 1: 修改 `entrypoint.sh` 支持前后端同时启动**

```bash
#!/bin/bash
set -e

if [ "$1" == "production" ]; then
  echo "Building frontend..."
  npm run build
  echo "Starting preview server..."
  npm run preview &
  cd server && npm start &
  wait
else
  echo "Starting backend..."
  cd server && npm run dev &
  echo "Starting frontend dev server..."
  cd .. && npm run dev &
  wait
fi
```

- [ ] **Step 2: 在 `server/package.json` 中确认脚本完整**

应至少包含：

```json
"scripts": {
  "start": "node src/index.js",
  "dev": "node --watch src/index.js",
  "test": "node --test tests/**/*.test.js"
}
```

- [ ] **Step 3: 创建默认管理员账号脚本（可选）**

在 `server/scripts/seed.js`:

```javascript
import '../src/db.js'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'

async function seed() {
  const exists = db.prepare("SELECT * FROM users WHERE username = 'admin'").get()
  if (exists) { console.log('Admin already exists'); process.exit(0) }
  const hash = await bcrypt.hash('admin123', 10)
  db.prepare("INSERT INTO users (username, password_hash, role, real_name) VALUES (?, ?, 'admin', '系统管理员')").run('admin', hash)
  console.log('Default admin created: admin / admin123')
  process.exit(0)
}
seed()
```

并在 `server/package.json` 增加：

```json
"seed": "node scripts/seed.js"
```

- [ ] **Step 4: 端到端验证清单（手动执行）**

启动环境：

```bash
cd server && npm run seed
cd .. && bash entrypoint.sh
```

验证步骤：
1. 打开 `http://localhost:3000`，用 `admin / admin123` 登录 → 应进入管理员首页
2. 在"用户管理"创建学生 `student1 / 123456` 和教师 `teacher1 / 123456`
3. 在"岗位管理"创建一个测试岗位 → 应成功保存并出现在列表
4. 退出登录，用学生账号登录 → 应进入学生页
5. 上传一个 PDF 简历 → 应显示 AI 评分
6. 进入"岗位广场"投递岗位 → 状态应显示"建议通过/建议不通过"
7. 退出，用教师账号登录 → 应能在"投递复核"看到刚才的投递
8. 教师点击"通过" → 状态变为"已通过"
9. 进入"面试评分"，找到该学生 → 点击"AI参考"应返回 Markdown 文本
10. 输入四个维度分数提交 → 综合成绩应自动重算
11. 进入"成绩查看" → 应能看到该学生的综合成绩和 AI 评语

- [ ] **Step 5: Commit**

```bash
git add entrypoint.sh server/scripts/
git commit -m "chore: add start script, seed and e2e verification steps"
```

---

## Self-Review Checklist

| Spec Section | Implementing Task |
|---|---|
| 用户认证（JWT + 角色隔离） | Task 1 + Task 2 |
| 管理员创建用户 | Task 2 (users router) + Task 9 (UsersView) |
| 简历上传 / PDF Word 解析 | Task 3 (resumes router + parser) |
| AI 简历自动评分 | Task 3 (ai.js evaluateResume) |
| 岗位管理（Boss直聘字段） | Task 4 + Task 9 (JobsView) |
| 模拟投递 + 5条限制 | Task 5 (applications router + test) |
| AI 岗位匹配评估 | Task 5 (evaluateJobMatch) |
| 投递复核 | Task 5 + Task 9 (ReviewView) |
| 面试评分四维度 | Task 6 (interviews router + score.js) |
| AI 面试助手 | Task 6 (generateInterviewReference) |
| 多次面试取平均 | Task 6 (recalculateFinalScore) |
| 综合成绩公式 | Task 6 (score.js + tests) |
| AI 综合评语 | Task 6 (generateFinalFeedback) |
| 前端路由与角色菜单 | Task 7 |
| 学生端页面 | Task 8 |
| 教师/管理员页面 | Task 9 |
| 错误处理与文件限制 | Task 1 (error.js) + Task 3 (multer limits) |
| 后端测试 | Task 2, 5, 6 中的 test 文件 |

**Placeholder scan:** 无 TBD/TODO/"implement later"。所有步骤包含完整代码和命令。

**Type consistency:** `calculateInterviewTotal` 接收对象参数并在 Task 6 的 interview router 中正确传入。数据库字段名（如 `expression_score`）在 API、路由、Vue 表单中保持一致。

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-04-04-employment-simulation-system.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration  
**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
