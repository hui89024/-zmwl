# AI模型配置API实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现AI模型配置管理API，支持管理员动态配置、测试OpenAI兼容和Anthropic AI模型

**Architecture:** 新增 `ai_configs` 表存储配置，创建独立路由处理CRUD和测试，改造 `utils/ai.js` 动态读取数据库配置，保持向后兼容

**Tech Stack:** Express, better-sqlite3, OpenAI SDK, Anthropic SDK

---

## 文件结构

| 文件 | 职责 |
|------|------|
| `server/src/db.js` | 添加 ai_configs 表创建语句 |
| `server/src/routes/ai-config.js` | 新的路由文件，实现3个API端点 |
| `server/src/utils/ai.js` | 新增配置读取函数，改造现有函数 |
| `server/src/index.js` | 注册新路由 |
| `server/package.json` | 添加 openai 依赖 |

---

## Task 1: 添加 openai 依赖

**Files:**
- Modify: `server/package.json:11-22`

- [ ] **Step 1: 安装 openai 包**

```bash
cd /home/devbox/project/server && npm install openai
```

Expected: `openai` 出现在 dependencies 中

- [ ] **Step 2: 验证安装**

```bash
cd /home/devbox/project/server && ls node_modules/openai
```

Expected: 目录存在

- [ ] **Step 3: Commit**

```bash
cd /home/devbox/project && git add server/package.json server/package-lock.json

git commit -m "deps: add openai package for AI config API"
```

---

## Task 2: 创建 ai_configs 数据库表

**Files:**
- Modify: `server/src/db.js:82-92`

- [ ] **Step 1: 在 db.js 末尾添加表创建语句**

```javascript
// server/src/db.js:82-92 之后添加

db.exec(`
  CREATE TABLE IF NOT EXISTS ai_configs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    base_url TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
    api_key TEXT NOT NULL,
    model TEXT NOT NULL DEFAULT 'gpt-3.5-turbo',
    provider TEXT NOT NULL DEFAULT 'openai' CHECK(provider IN ('openai', 'anthropic')),
    temperature REAL DEFAULT 0.7,
    max_tokens INTEGER DEFAULT 2000,
    is_active INTEGER DEFAULT 1,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`)
```

- [ ] **Step 2: Commit**

```bash
cd /home/devbox/project && git add server/src/db.js

git commit -m "feat(db): add ai_configs table for AI configuration storage"
```

---

## Task 3: 改造 utils/ai.js - 添加配置读取功能

**Files:**
- Modify: `server/src/utils/ai.js:1-81`

- [ ] **Step 1: 添加数据库导入和配置读取函数**

```javascript
// server/src/utils/ai.js:1-4 修改为
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { db } from '../db.js'

// 在文件末尾（parseJSONResponse之后）添加以下函数

export function maskApiKey(key) {
  if (!key || key.length < 13) return key
  return key.slice(0, 6) + '...' + key.slice(-6)
}

export function getActiveConfig() {
  const config = db.prepare('SELECT * FROM ai_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1').get()
  if (!config) return null
  return {
    id: config.id,
    baseURL: config.base_url,
    apiKey: config.api_key,
    model: config.model,
    provider: config.provider,
    temperature: config.temperature,
    maxTokens: config.max_tokens
  }
}

export function createAIClient(config) {
  if (config.provider === 'anthropic') {
    return new Anthropic({ apiKey: config.apiKey })
  }
  // openai compatible
  return new OpenAI({
    baseURL: config.baseURL,
    apiKey: config.apiKey
  })
}

// 用于测试连接的函数
export async function testAIConnection(config) {
  const client = createAIClient(config)
  
  if (config.provider === 'anthropic') {
    const response = await client.messages.create({
      model: config.model,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hi' }]
    })
    return { success: true, model: config.model }
  } else {
    // openai compatible
    const response = await client.chat.completions.create({
      model: config.model,
      messages: [{ role: 'user', content: 'Hi' }],
      max_tokens: 10
    })
    return { success: true, model: response.model || config.model }
  }
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/devbox/project && git add server/src/utils/ai.js

git commit -m "feat(ai): add config management utilities"
```

---

## Task 4: 改造 utils/ai.js - 动态使用数据库配置

**Files:**
- Modify: `server/src/utils/ai.js:6-21`

- [ ] **Step 1: 修改 evaluateResume 函数使用动态配置**

```javascript
// server/src/utils/ai.js 中 evaluateResume 函数替换为

export async function evaluateResume(text) {
  const config = getActiveConfig()
  if (!config) return { score: 60, reason: 'AI not configured' }
  
  try {
    const prompt = `你是一位 HR 专家，请根据以下简历内容给出一个百分制评分（0-100），并简要说明理由。以 JSON 格式返回，字段为 score 和 reason。简历内容：\n\n${text.slice(0, 4000)}`
    
    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 512,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { score: 60, reason: 'AI evaluation failed' }
      return parseJSONResponse(textContent)
    } else {
      // openai compatible
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 512,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { score: 60, reason: 'AI evaluation failed' }
      return parseJSONResponse(textContent)
    }
  } catch (err) {
    return { score: 60, reason: 'AI evaluation failed: ' + err.message }
  }
}
```

- [ ] **Step 2: 修改 evaluateJobMatch 函数**

```javascript
// server/src/utils/ai.js 中 evaluateJobMatch 函数替换为

export async function evaluateJobMatch(resumeText, job) {
  const config = getActiveConfig()
  if (!config) return { match_score: 60, suggestion: 'AI not configured', pass_recommendation: true }
  
  try {
    const prompt = `你是一位招聘专员。请根据以下简历和岗位信息，评估匹配度并给出建议。以 JSON 格式返回，字段为 match_score、suggestion、pass_recommendation（布尔值）。\n\n简历：\n${resumeText.slice(0, 2000)}\n\n岗位：${job.title}\n公司：${job.company}\n要求：${job.requirements}\n职责：${job.description}`
    
    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 512,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJSONResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 512,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJSONResponse(textContent)
    }
  } catch (err) {
    return { match_score: 60, suggestion: 'AI evaluation failed: ' + err.message, pass_recommendation: true }
  }
}
```

- [ ] **Step 3: 修改 generateInterviewReference 函数**

```javascript
// server/src/utils/ai.js 中 generateInterviewReference 函数替换为

export async function generateInterviewReference(resumeText, job) {
  const config = getActiveConfig()
  if (!config) return 'AI not configured'
  
  try {
    const prompt = `你是一位面试官。请根据以下简历和岗位信息，生成面试参考：1）推荐提问方向；2）评价参考要点。\n\n简历：\n${resumeText.slice(0, 2000)}\n\n岗位：${job.title}\n要求：${job.requirements}`
    
    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 600,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text || 'AI evaluation failed'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 600,
        temperature: config.temperature
      })
      return response.choices?.[0]?.message?.content || 'AI evaluation failed'
    }
  } catch (err) {
    return 'AI evaluation failed: ' + err.message
  }
}
```

- [ ] **Step 4: 修改 generateFinalFeedback 函数**

```javascript
// server/src/utils/ai.js 中 generateFinalFeedback 函数替换为

export async function generateFinalFeedback(resumeScore, interview, jobTitles) {
  const config = getActiveConfig()
  if (!config) return 'AI not configured'
  
  try {
    const prompt = `你是一位职业导师。学生简历得分 ${resumeScore}，面试维度得分：表达能力 ${interview.expression_score}，专业知识 ${interview.knowledge_score}，应变能力 ${interview.adaptability_score}，职业素养 ${interview.professionalism_score}。投递岗位包括：${jobTitles.join('、')}。请生成一段综合评价和改进建议。`
    
    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 600,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text || 'AI evaluation failed'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 600,
        temperature: config.temperature
      })
      return response.choices?.[0]?.message?.content || 'AI evaluation failed'
    }
  } catch (err) {
    return 'AI evaluation failed: ' + err.message
  }
}
```

- [ ] **Step 5: Commit**

```bash
cd /home/devbox/project && git add server/src/utils/ai.js

git commit -m "feat(ai): update AI functions to use dynamic database config"
```

---

## Task 5: 创建 ai-config 路由

**Files:**
- Create: `server/src/routes/ai-config.js`

- [ ] **Step 1: 创建路由文件**

```javascript
// server/src/routes/ai-config.js
import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { db } from '../db.js'
import { maskApiKey, testAIConnection } from '../utils/ai.js'

const router = Router()

// GET /api/admin/ai-config - 获取当前配置
router.get('/ai-config', authenticate, requireRole('admin'), (req, res) => {
  const row = db.prepare('SELECT * FROM ai_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1').get()
  
  if (!row) {
    return res.status(404).json({ code: 404, message: 'AI config not found' })
  }
  
  res.json({
    id: row.id,
    baseURL: row.base_url,
    apiKey: maskApiKey(row.api_key),
    model: row.model,
    provider: row.provider,
    temperature: row.temperature,
    maxTokens: row.max_tokens
  })
})

// POST /api/admin/ai-config - 保存配置
router.post('/ai-config', authenticate, requireRole('admin'), (req, res) => {
  const { baseURL, apiKey, model, provider, temperature, maxTokens } = req.body
  
  // 验证必填字段
  if (!baseURL || !apiKey || !model || !provider) {
    return res.status(400).json({ code: 400, message: 'Missing required fields' })
  }
  
  // 验证 provider
  if (!['openai', 'anthropic'].includes(provider)) {
    return res.status(400).json({ code: 400, message: 'Invalid provider' })
  }
  
  // 先禁用所有配置
  db.prepare('UPDATE ai_configs SET is_active = 0').run()
  
  // 插入新配置
  const result = db.prepare(`
    INSERT INTO ai_configs (base_url, api_key, model, provider, temperature, max_tokens, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `).run(baseURL, apiKey, model, provider, temperature ?? 0.7, maxTokens ?? 2000)
  
  res.status(201).json({
    id: result.lastInsertRowid,
    baseURL,
    apiKey: maskApiKey(apiKey),
    model,
    provider,
    temperature: temperature ?? 0.7,
    maxTokens: maxTokens ?? 2000
  })
})

// POST /api/admin/ai-config/test - 测试连接
router.post('/ai-config/test', authenticate, requireRole('admin'), async (req, res) => {
  const { baseURL, apiKey, model, provider, temperature, maxTokens } = req.body
  
  // 验证必填字段
  if (!baseURL || !apiKey || !model || !provider) {
    return res.status(400).json({ code: 400, message: 'Missing required fields' })
  }
  
  try {
    const result = await testAIConnection({
      baseURL,
      apiKey,
      model,
      provider,
      temperature,
      maxTokens
    })
    
    res.json({
      success: true,
      model: result.model,
      message: '连接成功'
    })
  } catch (err) {
    res.json({
      success: false,
      message: '连接失败: ' + err.message
    })
  }
})

export default router
```

- [ ] **Step 2: Commit**

```bash
cd /home/devbox/project && git add server/src/routes/ai-config.js

git commit -m "feat(api): add AI config management routes"
```

---

## Task 6: 注册路由

**Files:**
- Modify: `server/src/index.js:14-31`

- [ ] **Step 1: 导入并注册新路由**

```javascript
// server/src/index.js:14 之后添加
import aiConfigRouter from './routes/ai-config.js'

// server/src/index.js:31 之前添加
application.use('/api/admin', aiConfigRouter)
```

完整修改后文件应如下：

```javascript
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import './db.js'
import { errorHandler } from './middleware/error.js'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'
import resumesRouter from './routes/resumes.js'
import jobsRouter from './routes/jobs.js'
import applicationsRouter from './routes/applications.js'
import interviewsRouter from './routes/interviews.js'
import scoresRouter from './routes/scores.js'
import aiConfigRouter from './routes/ai-config.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3001

export function createApp() {
  const application = express()
  application.use(cors())
  application.use(express.json())
  application.use('/uploads', express.static(path.resolve(process.env.UPLOAD_DIR || './uploads')))
  application.get('/api/health', (req, res) => res.json({ ok: true }))
  application.use('/api/auth', authRouter)
  application.use('/api/users', usersRouter)
  application.use('/api/resumes', resumesRouter)
  application.use('/api/jobs', jobsRouter)
  application.use('/api/applications', applicationsRouter)
  application.use('/api/interviews', interviewsRouter)
  application.use('/api/scores', scoresRouter)
  application.use('/api/admin', aiConfigRouter)
  application.use(errorHandler)
  return application
}

if (process.env.NODE_ENV !== 'test') {
  const app = createApp()
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}
```

- [ ] **Step 2: Commit**

```bash
cd /home/devbox/project && git add server/src/index.js

git commit -m "feat(server): register AI config routes"
```

---

## Task 7: 启动服务器并测试

- [ ] **Step 1: 启动后端服务**

```bash
cd /home/devbox/project/server && npm run dev
```

Expected: `Server running on http://localhost:3001`

- [ ] **Step 2: 测试获取配置（应返回404，因为还没有配置）**

```bash
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  http://localhost:3001/api/admin/ai-config
```

Expected: `{"code":404,"message":"AI config not found"}`

- [ ] **Step 3: 测试保存配置**

```bash
curl -X POST -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "baseURL": "https://aiproxy.bja.sealos.run",
    "apiKey": "sk-1slayCDo7sQoFiEV0MCRmSWvnEZy3e1QHiyueRBQnUZI4RiQ",
    "model": "MiniMax-M2.7-highspeed",
    "provider": "openai",
    "temperature": 0.7,
    "maxTokens": 2000
  }' \
  http://localhost:3001/api/admin/ai-config
```

Expected: 返回配置对象，apiKey 为脱敏格式

- [ ] **Step 4: 测试连接**

```bash
curl -X POST -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{
    "baseURL": "https://aiproxy.bja.sealos.run",
    "apiKey": "sk-1slayCDo7sQoFiEV0MCRmSWvnEZy3e1QHiyueRBQnUZI4RiQ",
    "model": "MiniMax-M2.7-highspeed",
    "provider": "openai"
  }' \
  http://localhost:3001/api/admin/ai-config/test
```

Expected: `{"success":true,"model":"MiniMax-M2.7-highspeed","message":"连接成功"}`

- [ ] **Step 5: Commit**

```bash
cd /home/devbox/project && git status
git log --oneline -3
```

---

## 验证清单

- [ ] `GET /api/admin/ai-config` 返回当前配置（apiKey脱敏）
- [ ] `POST /api/admin/ai-config` 保存配置到数据库
- [ ] `POST /api/admin/ai-config/test` 测试连接成功
- [ ] 原有AI功能（简历评分、岗位匹配等）正常工作
- [ ] 权限控制：非管理员无法访问

---

## 自审检查

**Spec coverage:**
- ✅ GET /api/admin/ai-config - Task 5 Step 1
- ✅ POST /api/admin/ai-config - Task 5 Step 2
- ✅ POST /api/admin/ai-config/test - Task 5 Step 3
- ✅ Database table creation - Task 2
- ✅ utils/ai.js dynamic config - Task 3, Task 4
- ✅ OpenAI SDK support - Task 1, Task 3
- ✅ Mask API key - Task 3

**No placeholders:** All code complete, no TODOs

**Type consistency:** All function names and types consistent
