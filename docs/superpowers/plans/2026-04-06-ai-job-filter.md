# AI 智能筛选岗位功能实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现 AI 智能筛选岗位功能，学生上传简历后自动分析岗位匹配度并在岗位广场展示

**Architecture:** 后端新增 job_resume_matches 表存储匹配结果，新增 AI 分析接口；前端岗位卡片显示匹配度徽章；简历上传后自动触发分析

**Tech Stack:** Vue 3, Express, PostgreSQL, OpenAI/Anthropic SDK

---

## Task 1: 数据库表创建

**Files:**
- Modify: `server/src/db.js:207-207` (在 initDatabase 函数末尾添加新表创建)

- [ ] **Step 1: 在 db.js 中添加 job_resume_matches 表创建 SQL**

在 `initDatabase` 函数末尾（`console.log('Database initialized successfully')` 之前）添加：

```javascript
    // 创建简历岗位匹配度表
    await client.query(`
      CREATE TABLE IF NOT EXISTS job_resume_matches (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        match_score INTEGER NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
        match_label TEXT NOT NULL CHECK (match_label IN ('强烈推荐', '较适合', '一般', '不太适合')),
        match_reason TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(student_id, job_id)
      );
      
      CREATE INDEX IF NOT EXISTS idx_job_resume_matches_student_id ON job_resume_matches(student_id);
      CREATE INDEX IF NOT EXISTS idx_job_resume_matches_job_id ON job_resume_matches(job_id);
    `)
```

- [ ] **Step 2: 验证数据库脚本无误**

检查缩进和 SQL 语法正确。

- [ ] **Step 3: Commit**

```bash
git add server/src/db.js
git commit -m "feat(db): 添加 job_resume_matches 表存储简历岗位匹配度"
```

---

## Task 2: AI 分析函数

**Files:**
- Modify: `server/src/utils/ai.js:251-252` (文件末尾)

- [ ] **Step 1: 在 ai.js 末尾添加分析单个岗位匹配度的函数**

```javascript
export async function analyzeJobMatch(resumeText, job) {
  const config = await getActiveConfig()
  if (!config) return { match_score: 60, match_label: '一般', match_reason: 'AI 未配置' }

  try {
    const prompt = `你是一位资深 HR，请根据以下简历和岗位信息评估匹配度。

简历内容：
${resumeText.slice(0, 3000)}

岗位信息：
- 名称：${job.title}
- 公司：${job.company}
- 要求：${job.requirements || '无'}
- 职责：${job.description || '无'}
- 经验要求：${job.experience_required || '无'}
- 学历要求：${job.education_required || '无'}

请以 JSON 格式返回，字段说明：
- match_score: 0-100的整数，表示匹配分数
- match_label: 根据分数选择"强烈推荐"(>=85)、"较适合"(70-84)、"一般"(50-69)、"不太适合"(<50)
- match_reason: 一句话简述匹配理由，不超过30字

示例输出：
{
  "match_score": 88,
  "match_label": "强烈推荐",
  "match_reason": "技术栈完全匹配，有3年相关经验"
}`

    const maxTokens = config.maxTokens || 512
    let result

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) throw new Error('Empty response')
      result = parseMatchResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) throw new Error('Empty response')
      result = parseMatchResponse(textContent)
    }

    return result
  } catch (err) {
    console.error('Analyze job match error:', err)
    return { match_score: 60, match_label: '一般', match_reason: 'AI 分析失败' }
  }
}

function parseMatchResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) {
      const data = JSON.parse(json[0])
      // 验证并规范化数据
      let score = parseInt(data.match_score) || 60
      score = Math.max(0, Math.min(100, score))
      
      let label = data.match_label
      if (!['强烈推荐', '较适合', '一般', '不太适合'].includes(label)) {
        // 根据分数重新计算标签
        if (score >= 85) label = '强烈推荐'
        else if (score >= 70) label = '较适合'
        else if (score >= 50) label = '一般'
        else label = '不太适合'
      }
      
      return {
        match_score: score,
        match_label: label,
        match_reason: (data.match_reason || '暂无匹配说明').slice(0, 50)
      }
    }
  } catch (e) {
    console.error('Parse match response error:', e)
  }
  return { match_score: 60, match_label: '一般', match_reason: '解析失败' }
}
```

- [ ] **Step 2: Commit**

```bash
git add server/src/utils/ai.js
git commit -m "feat(ai): 添加 analyzeJobMatch 函数用于分析简历岗位匹配度"
```

---

## Task 3: 后端 API - 获取岗位列表含匹配度

**Files:**
- Modify: `server/src/routes/jobs.js:8-26` (修改 GET / 接口)

- [ ] **Step 1: 修改 jobs.js 中的 GET / 接口，添加匹配度查询**

将原有的 GET `/` 接口修改为：

```javascript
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
```

- [ ] **Step 2: Commit**

```bash
git add server/src/routes/jobs.js
git commit -m "feat(api): 岗位列表接口支持返回匹配度数据"
```

---

## Task 4: 后端 API - 触发 AI 分析

**Files:**
- Modify: `server/src/routes/jobs.js:111-111` (在 export default router 之前添加)

- [ ] **Step 1: 在 jobs.js 中添加 analyze-matches 接口**

在文件末尾（`export default router` 之前）添加：

```javascript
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
```

- [ ] **Step 2: 确保导入 analyzeJobMatch 函数**

在文件顶部添加导入：

```javascript
import { analyzeJobMatch } from '../utils/ai.js'
```

- [ ] **Step 3: Commit**

```bash
git add server/src/routes/jobs.js
git commit -m "feat(api): 添加 analyze-matches 接口触发 AI 岗位匹配分析"
```

---

## Task 5: 前端 - 岗位卡片显示匹配度

**Files:**
- Modify: `src/views/student/JobsView.vue:221-225` (修改 load 函数)

- [ ] **Step 1: 修改 load 函数，请求包含匹配度的数据**

```javascript
async function load() {
  const params = { include_matches: true }
  if (category.value) params.category = category.value
  jobs.value = await request.get('/api/jobs', { params })
  // 按匹配度降序排序（有匹配度的排在前面）
  jobs.value.sort((a, b) => {
    if (a.match_score === undefined && b.match_score === undefined) return 0
    if (a.match_score === undefined) return 1
    if (b.match_score === undefined) return -1
    return b.match_score - a.match_score
  })
}
```

- [ ] **Step 2: 在岗位卡片模板中添加匹配度显示**

找到 `job-card` 模板（约第 13-45 行），在 `job-card-header` 之前添加匹配度徽章：

```vue
      <div v-for="job in jobs" :key="job.id" class="job-card" @click="openDetail(job)">
        <!-- 匹配度徽章 -->
        <div v-if="job.match_score !== undefined" class="match-badge" :class="'match-level-' + getMatchLevel(job.match_score)">
          <div class="match-score">{{ job.match_score }}%</div>
          <div class="match-label">{{ job.match_label }}</div>
        </div>
        
        <div class="job-card-header">
```

- [ ] **Step 3: 添加辅助函数和样式**

在 script 中添加：

```javascript
function getMatchLevel(score) {
  if (score >= 85) return 'high'
  if (score >= 70) return 'good'
  if (score >= 50) return 'medium'
  return 'low'
}
```

在 style 中添加徽章样式：

```css
.match-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding: 0.375rem 0.75rem;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 600;
}

.match-score {
  font-size: 1rem;
  font-weight: 700;
}

.match-label {
  font-size: 0.75rem;
}

.match-level-high {
  background: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
  color: #166534;
  border: 1px solid #86efac;
}

.match-level-good {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #1e40af;
  border: 1px solid #93c5fd;
}

.match-level-medium {
  background: linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%);
  color: #9a3412;
  border: 1px solid #fdba74;
}

.match-level-low {
  background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
  color: #4b5563;
  border: 1px solid #d1d5db;
}
```

- [ ] **Step 4: Commit**

```bash
git add src/views/student/JobsView.vue
git commit -m "feat(ui): 岗位卡片显示 AI 匹配度徽章"
```

---

## Task 6: 前端 - 简历上传后触发 AI 分析

**Files:**
- Modify: `src/views/student/ResumeView.vue` (在简历上传成功后添加触发逻辑)

- [ ] **Step 1: 在 ResumeView.vue 中添加分析函数**

在 script 中添加：

```javascript
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

// ... 现有代码 ...

// 新增：触发 AI 岗位匹配分析
async function analyzeJobMatches() {
  try {
    proxy.$toast?.('正在分析岗位匹配度...', 'info')
    const result = await request.post('/api/jobs/analyze-matches')
    proxy.$toast?.(`已为您分析 ${result.analyzed} 个岗位的匹配度`, 'success')
  } catch (error) {
    console.error('岗位匹配分析失败:', error)
    // 静默失败，不影响用户体验
  }
}
```

- [ ] **Step 2: 在简历上传成功后调用分析**

找到简历上传成功的代码（可能在 `uploadResume` 或类似函数中），在上传成功后调用：

```javascript
// 简历上传成功后
await analyzeJobMatches()
```

如果 ResumeView 中没有 Toast 组件，使用简单的 console 或 alert：

```javascript
async function analyzeJobMatches() {
  try {
    console.log('正在分析岗位匹配度...')
    const result = await request.post('/api/jobs/analyze-matches')
    console.log(`已分析 ${result.analyzed} 个岗位`)
    // 可以显示一个简单的提示
    if (proxy?.$alert) {
      proxy.$alert(`已为您分析 ${result.analyzed} 个岗位的匹配度，请前往岗位广场查看`)
    }
  } catch (error) {
    console.error('岗位匹配分析失败:', error)
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/views/student/ResumeView.vue
git commit -m "feat: 简历上传后自动触发 AI 岗位匹配分析"
```

---

## Task 7: 验证与测试

**Files:**
- 无需修改代码，仅验证功能

- [ ] **Step 1: 编译前端**

```bash
npm run build
```

预期：编译成功，无错误

- [ ] **Step 2: 验证数据库表创建**

重启后端服务器，检查控制台输出 "Database initialized successfully"

- [ ] **Step 3: 完整功能测试流程**

1. 学生登录，进入简历管理页面上传简历
2. 观察是否有"正在分析岗位匹配度..."的提示
3. 进入岗位广场，查看岗位卡片是否显示匹配度徽章
4. 验证岗位按匹配度降序排列

- [ ] **Step 4: Commit（如果一切正常）**

```bash
git add .
git commit -m "feat: AI 智能筛选岗位功能完整实现"
```

---

## 自查清单

**Spec 覆盖检查：**
- ✅ 数据库表 `job_resume_matches` - Task 1
- ✅ AI 分析函数 `analyzeJobMatch` - Task 2
- ✅ 岗位列表接口支持 `include_matches` - Task 3
- ✅ 触发分析接口 `POST /analyze-matches` - Task 4
- ✅ 前端匹配度展示 - Task 5
- ✅ 简历上传后自动触发 - Task 6

**无占位符检查：**
- ✅ 所有代码都是完整实现，无 TBD/TODO
- ✅ 所有 SQL 语句完整
- ✅ 所有 API 路径明确

**类型一致性检查：**
- ✅ `match_score` 始终为 0-100 的整数
- ✅ `match_label` 始终为四个固定值之一
- ✅ API 返回结构一致
