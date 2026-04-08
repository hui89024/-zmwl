# 职面未来系统 - 修改完善建议

## 一、代码质量改进

### 1.1 消除重复代码

**问题**：多个路由文件中存在相同的 `recordLog` 辅助函数

```javascript
// 当前：auth.js, applications.js, signin.js 等文件都有重复代码
async function recordLog(req, action, targetType, targetId, targetName, details = {}) {
  await logOperation({...})
}
```

**建议**：
```javascript
// utils/logger.js - 统一封装
export async function recordLog(req, action, options = {}) {
  const { targetType, targetId, targetName, details } = options
  return logOperation({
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
```

### 1.2 统一错误处理

**问题**：错误处理分散，格式不统一

**建议**：
```javascript
// middleware/error-handler.js
class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = true
  }
}

// 统一错误响应格式
{
  "success": false,
  "code": "INVALID_INPUT",
  "message": "参数错误",
  "details": { "field": "username", "issue": "不能为空" }
}
```

### 1.3 输入验证规范化

**问题**：缺少统一的输入验证，依赖手动检查

**建议**：使用 Joi 或 Zod 进行声明式验证

```javascript
// validators/user.validator.js
import { z } from 'zod'

export const createUserSchema = z.object({
  username: z.string().min(3).max(20),
  role: z.enum(['student', 'teacher', 'admin']),
  real_name: z.string().min(2).max(50),
  // ...
})

// 路由中使用
router.post('/', validate(createUserSchema), async (req, res) => {
  // req.body 已通过验证
})
```

---

## 二、性能优化

### 2.1 数据库查询优化

**问题**：多处存在 N+1 查询问题

**示例**：
```javascript
// 当前：applications.js 中
const applications = await db.prepare('SELECT * FROM applications').all()
for (const app of applications) {
  const student = await db.prepare('SELECT * FROM users WHERE id = ?').get(app.student_id)
  const job = await db.prepare('SELECT * FROM jobs WHERE id = ?').get(app.job_id)
  // ... 多次查询
}
```

**建议**：使用 JOIN 一次性查询
```sql
SELECT 
  a.*,
  u.real_name as student_name,
  j.title as job_title,
  j.company
FROM applications a
JOIN users u ON a.student_id = u.id
JOIN jobs j ON a.job_id = j.id
```

### 2.2 添加数据库索引

**建议添加的索引**：
```sql
-- 简历查询优化
CREATE INDEX idx_resumes_student_status ON resumes(student_id, status);

-- 投递查询优化
CREATE INDEX idx_applications_student ON applications(student_id);
CREATE INDEX idx_applications_job ON applications(job_id);
CREATE INDEX idx_applications_status ON applications(final_status);

-- 面试查询优化
CREATE INDEX idx_interviews_student ON interviews(student_id);
CREATE INDEX idx_interviews_teacher ON interviews(teacher_id);

-- 日志查询优化
CREATE INDEX idx_logs_created_at_desc ON operation_logs(created_at DESC);
```

### 2.3 缓存策略

**建议实现**：
```javascript
// utils/cache.js
import NodeCache from 'node-cache'

const cache = new NodeCache({ stdTTL: 300 }) // 5分钟

// 岗位列表缓存（数据变动较少）
export async function getCachedJobs() {
  const key = 'jobs:list'
  let jobs = cache.get(key)
  if (!jobs) {
    jobs = await db.prepare('SELECT * FROM jobs WHERE is_active = 1').all()
    cache.set(key, jobs)
  }
  return jobs
}

// 清除缓存
export function clearJobCache() {
  cache.del('jobs:list')
}
```

### 2.4 文件上传优化

**当前问题**：大PDF文件解析可能阻塞事件循环

**建议**：
```javascript
// 使用 worker_threads 处理PDF解析
import { Worker } from 'worker_threads'

async function extractTextAsync(filePath) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('./workers/pdf-parser.js')
    worker.postMessage({ filePath })
    worker.on('message', resolve)
    worker.on('error', reject)
  })
}
```

---

## 三、安全性增强

### 3.1 速率限制

**建议实现**：
```javascript
// middleware/rate-limit.js
import rateLimit from 'express-rate-limit'

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100, // 限制每个IP 100个请求
  message: { success: false, message: '请求过于频繁，请稍后再试' }
})

export const loginLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1小时
  max: 5, // 登录失败5次锁定
  skipSuccessfulRequests: true
})
```

### 3.2 SQL注入防护检查

**当前状态**：使用参数化查询，基本安全

**建议**：
- 所有动态SQL使用参数化查询 ✓（已实现）
- 避免字符串拼接SQL
- 定期进行SQL注入扫描

### 3.3 XSS防护

**建议**：
```javascript
// middleware/xss-protection.js
import xss from 'xss'

export function sanitizeInput(req, res, next) {
  if (req.body) {
    req.body = sanitizeObject(req.body)
  }
  next()
}

function sanitizeObject(obj) {
  const sanitized = {}
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = xss(value)
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value)
    } else {
      sanitized[key] = value
    }
  }
  return sanitized
}
```

### 3.4 敏感信息脱敏

**建议**：
```javascript
// utils/mask.js
export function maskPhone(phone) {
  return phone?.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

export function maskEmail(email) {
  return email?.replace(/(.{2}).*(@.*)/, '$1***$2')
}

// 日志中自动脱敏
export function sanitizeLogData(data) {
  const sensitive = ['password', 'api_key', 'token', 'phone', 'email']
  const sanitized = { ...data }
  for (const key of sensitive) {
    if (sanitized[key]) sanitized[key] = '***'
  }
  return sanitized
}
```

---

## 四、用户体验优化

### 4.1 加载状态优化

**问题**：部分操作缺少加载提示

**建议统一封装**：
```javascript
// utils/request.js - 添加全局loading
let loadingCount = 0

request.interceptors.request.use(config => {
  if (config.showLoading !== false) {
    loadingCount++
    showGlobalLoading()
  }
  return config
})

request.interceptors.response.use(
  response => {
    if (response.config.showLoading !== false) {
      loadingCount--
      if (loadingCount === 0) hideGlobalLoading()
    }
    return response
  },
  error => {
    loadingCount = 0
    hideGlobalLoading()
    return Promise.reject(error)
  }
)
```

### 4.2 表单验证增强

**建议**：前端实时验证
```vue
<!-- ResumeScoresView.vue -->
<template>
  <input
    type="number"
    v-model.number="editScore"
    :class="{ 'error': validationError }"
    @blur="validateScore"
  />
  <span v-if="validationError" class="error-text">{{ validationError }}</span>
</template>

<script>
function validateScore() {
  if (editScore.value < 0 || editScore.value > 100) {
    validationError.value = '评分必须在 0-100 之间'
    return false
  }
  validationError.value = ''
  return true
}
</script>
```

### 4.3 操作确认优化

**建议**：危险操作二次确认
```javascript
// 使用更友好的确认框
import { ElMessageBox } from 'element-plus'

async function confirmDelete() {
  try {
    await ElMessageBox.confirm(
      '删除后数据无法恢复，是否继续？',
      '确认删除',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    // 执行删除
  } catch {
    // 取消
  }
}
```

### 4.4 空状态优化

**当前**：部分页面空状态提示不够友好

**建议统一空状态组件**：
```vue
<!-- components/EmptyState.vue -->
<template>
  <div class="empty-state">
    <img :src="icon" alt="empty" />
    <h3>{{ title }}</h3>
    <p>{{ description }}</p>
    <button v-if="actionText" @click="$emit('action')">{{ actionText }}</button>
  </div>
</template>
```

---

## 五、功能完善建议

### 5.1 批量操作功能

| 模块 | 批量操作 | 优先级 |
|------|----------|--------|
| 用户管理 | 批量导入、批量删除 | 高 |
| 岗位管理 | 批量启用/禁用 | 中 |
| 简历评分 | 批量导出 | 中 |
| 投递审核 | 批量通过/拒绝 | 高 |

**实现示例**：
```javascript
// 批量导入用户
router.post('/batch-import', async (req, res) => {
  const { users } = req.body
  const results = []
  const errors = []

  for (const user of users) {
    try {
      const result = await createUser(user)
      results.push(result)
    } catch (error) {
      errors.push({ user, error: error.message })
    }
  }

  res.json({
    success: errors.length === 0,
    imported: results.length,
    failed: errors.length,
    errors
  })
})
```

### 5.2 数据导出增强

**建议支持格式**：
- Excel (.xlsx) - 使用 exceljs
- PDF 报告 - 使用 puppeteer
- CSV - 已有支持

```javascript
// utils/export.js
import ExcelJS from 'exceljs'

export async function exportToExcel(data, columns, filename) {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Sheet1')

  worksheet.columns = columns
  worksheet.addRows(data)

  // 设置样式
  worksheet.getRow(1).font = { bold: true }

  res.setHeader('Content-Type', 'application/vnd.openxmlformats')
  res.setHeader('Content-Disposition', `attachment; filename=${filename}`)
  await workbook.xlsx.write(res)
}
```

### 5.3 通知机制

**建议实现站内通知**：
```javascript
// 数据库表
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  type VARCHAR(50), -- 'resume_evaluated', 'application_reviewed', etc.
  title TEXT NOT NULL,
  content TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

// 触发场景
- 简历被评价后通知学生
- 投递被审核后通知学生
- 面试被评分后通知学生
- 被分配为面试官时通知教师
```

### 5.4 数据备份机制

**建议**：
```javascript
// scripts/backup.js
import { exec } from 'child_process'
import cron from 'node-cron'

// 每日凌晨3点自动备份
cron.schedule('0 3 * * *', () => {
  const filename = `backup_${new Date().toISOString().split('T')[0]}.sql`
  exec(`pg_dump -h ${DB_HOST} -U ${DB_USER} ${DB_NAME} > /backups/${filename}`)
})
```

---

## 六、架构改进

### 6.1 服务分层

**当前**：控制器直接操作数据库

**建议分层**：
```
src/
├── controllers/    # 控制器层 - 处理HTTP请求
├── services/       # 服务层 - 业务逻辑
├── repositories/   # 数据层 - 数据库操作
├── models/         # 模型定义
└── utils/          # 工具函数
```

**示例**：
```javascript
// services/resume.service.js
export class ResumeService {
  async evaluateResume(resumeId, teacherId, score, suggestion) {
    // 1. 验证权限
    // 2. 更新评分
    // 3. 更新最终成绩
    // 4. 记录日志
    // 5. 发送通知
    return await db.transaction(async (trx) => {
      // 事务处理
    })
  }
}
```

### 6.2 API版本控制

**建议**：
```javascript
// 路由版本控制
app.use('/api/v1', routesV1)
app.use('/api/v2', routesV2)

// 或 Header 控制
app.use('/api', (req, res, next) => {
  const version = req.headers['api-version'] || 'v1'
  req.apiVersion = version
  next()
})
```

### 6.3 配置管理

**建议**：使用集中配置
```javascript
// config/index.js
export const config = {
  database: {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    // ...
  },
  ai: {
    defaultProvider: process.env.AI_PROVIDER || 'openai',
    timeout: 30000,
    retryCount: 3
  },
  upload: {
    maxSize: 10 * 1024 * 1024,
    allowedTypes: ['application/pdf']
  }
}
```

---

## 七、测试完善

### 7.1 单元测试覆盖

**建议测试范围**：
```
✓ 工具函数 (utils/*.js)
✓ 业务逻辑 (services/*.js)
✓ 数据验证 (validators/*.js)
○ 数据库操作 (repositories/*.js)
○ API接口 (routes/*.js)
```

```javascript
// tests/utils/score.test.js
import { describe, it, expect } from 'vitest'
import { calculateFinalScore } from '../../src/utils/score.js'

describe('calculateFinalScore', () => {
  it('should calculate correct final score', () => {
    const result = calculateFinalScore(80, 90) // 简历80，面试90
    expect(result).toBe(87) // 80*0.3 + 90*0.7
  })
})
```

### 7.2 API集成测试

```javascript
// tests/api/auth.test.js
import request from 'supertest'
import { app } from '../../src/index.js'

describe('POST /api/auth/login', () => {
  it('should return token for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'admin123' })

    expect(res.status).toBe(200)
    expect(res.body.token).toBeDefined()
  })
})
```

### 7.3 E2E测试

```javascript
// tests/e2e/resume-flow.spec.js
test('complete resume evaluation flow', async ({ page }) => {
  // 1. 学生上传简历
  // 2. 教师查看并评分
  // 3. 学生查看评价
  // 4. 学生重新上传
  // 5. 教师重新评分
})
```

---

## 八、监控与日志

### 8.1 性能监控

**建议接入**：
```javascript
// middleware/metrics.js
import promClient from 'prom-client'

// 请求耗时直方图
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 2, 5]
})

// 接口调用次数
const httpRequestsTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
})
```

### 8.2 错误监控

**建议接入 Sentry**：
```javascript
import * as Sentry from '@sentry/node'

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
})

// 自动捕获未处理异常
app.use(Sentry.Handlers.errorHandler())
```

### 8.3 日志分级

**建议**：
```javascript
// utils/logger.js
import winston from 'winston'

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console()
  ]
})

// 使用
logger.info('User logged in', { userId: 123 })
logger.error('Database connection failed', { error: err.message })
```

---

## 九、前端优化

### 9.1 组件拆分

**建议将大组件拆分**：
```
ResumeScoresView.vue (当前 1222行)
├── components/
│   ├── ResumeTable.vue
│   ├── EvaluateModal.vue
│   ├── ResumePreviewModal.vue
│   └── PreviousSuggestionModal.vue
```

### 9.2 状态管理

**建议**：使用 Pinia 管理全局状态
```javascript
// stores/user.js
export const useUserStore = defineStore('user', {
  state: () => ({
    info: null,
    permissions: []
  }),
  actions: {
    async fetchInfo() {
      this.info = await request.get('/api/auth/me')
    }
  }
})
```

### 9.3 虚拟滚动

**建议**：大数据列表使用虚拟滚动
```vue
<!-- 简历评分列表可能很长 -->
<RecycleScroller
  class="scroller"
  :items="filteredData"
  :item-size="50"
  key-field="resume_id"
>
  <template #default="{ item }">
    <ResumeRow :data="item" />
  </template>
</RecycleScroller>
```

---

## 十、优先级排序

### 高优先级（建议1周内完成）

1. ✅ 消除重复代码（recordLog）
2. ✅ 添加数据库索引
3. ✅ 输入验证规范化
4. ✅ 速率限制（登录接口）
5. ✅ 敏感信息脱敏

### 中优先级（建议1个月内完成）

6. 数据库查询优化（N+1问题）
7. 缓存机制实现
8. 批量操作功能
9. 表单验证增强
10. 单元测试覆盖

### 低优先级（建议3个月内完成）

11. 服务分层重构
12. 通知机制
13. 性能监控
14. 组件拆分
15. E2E测试

---

*文档生成时间：2026-04-08*  
*建议根据实际业务需求调整优先级*
