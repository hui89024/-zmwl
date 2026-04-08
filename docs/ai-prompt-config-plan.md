# AI提示词配置功能 - 实施计划

## 项目概述
在管理员端添加AI提示词配置功能，让管理员可以自定义各种AI场景的提示词，替代现有的硬编码提示词。

---

## Phase 0: 文档发现总结

### 现有系统分析

**AI配置表结构 (ai_configs)**:
```sql
CREATE TABLE ai_configs (
  id SERIAL PRIMARY KEY,
  base_url TEXT NOT NULL,
  api_key TEXT NOT NULL,
  model TEXT NOT NULL,
  provider TEXT NOT NULL,
  temperature REAL DEFAULT 0.7,
  max_tokens INTEGER DEFAULT 2000,
  is_active INTEGER DEFAULT 1
);
```

**现有AI使用场景 (ai.js)**:
1. `evaluateResume()` - 简历初评
2. `reEvaluateResume()` - 简历二次评分
3. `generateInterviewReference()` - 生成面试参考
4. `generateFinalFeedback()` - 生成最终反馈
5. `evaluateJobMatch()` - 岗位匹配评估
6. `generateInterviewComment()` - 生成面试评语
7. `generateResumeModification()` - 生成修改意见
8. `generateSimpleComment()` - 生成简单评价

**现有前端配置页面**:
- AIConfigView.vue - 仅配置API参数

---

## Phase 1: 数据库设计

### 1.1 创建提示词配置表

```sql
-- ai_prompts 表
CREATE TABLE ai_prompts (
  id SERIAL PRIMARY KEY,
  prompt_key VARCHAR(50) UNIQUE NOT NULL,  -- 提示词标识
  prompt_name VARCHAR(100) NOT NULL,        -- 显示名称
  description TEXT,                         -- 用途说明
  system_prompt TEXT,                       -- 系统提示词（可选）
  user_prompt TEXT NOT NULL,                -- 用户提示词模板
  variables JSONB,                          -- 可用变量列表
  model_params JSONB,                       -- 模型参数覆盖
  is_enabled BOOLEAN DEFAULT TRUE,          -- 是否启用
  is_editable BOOLEAN DEFAULT TRUE,         -- 是否可编辑
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_ai_prompts_key ON ai_prompts(prompt_key);
CREATE INDEX idx_ai_prompts_enabled ON ai_prompts(is_enabled);
```

### 1.2 默认提示词数据

| prompt_key | prompt_name | 说明 |
|------------|-------------|------|
| resume_evaluate | 简历初评 | 首次上传简历的AI评分 |
| resume_re_evaluate | 简历复评 | 修改后重新评分，对比改进 |
| resume_modification | 生成修改意见 | 告诉学生如何修改简历 |
| resume_simple_comment | 生成简单评价 | 简短评语 |
| job_match | 岗位匹配评估 | 简历与岗位匹配度 |
| interview_reference | 面试参考生成 | 面试官参考问题 |
| interview_comment | 面试评语生成 | 基于评分生成评语 |
| final_feedback | 最终反馈生成 | 综合评价建议 |

---

## Phase 2: 后端API开发

### 2.1 API路由设计

```javascript
// GET /api/admin/ai-prompts
// 获取所有提示词配置列表

// GET /api/admin/ai-prompts/:key
// 获取单个提示词详情

// PUT /api/admin/ai-prompts/:key
// 更新提示词配置

// POST /api/admin/ai-prompts/:key/reset
// 恢复默认提示词

// POST /api/admin/ai-prompts/:key/test
// 测试提示词效果（使用示例数据）
```

### 2.2 路由实现 (server/src/routes/ai-prompts.js)

参考模式：复制 ai-config.js 的结构

```javascript
import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { db } from '../db.js'
import { logOperation } from './logs.js'

const router = Router()

// 获取所有提示词
router.get('/ai-prompts', authenticate, requireRole('admin'), async (req, res) => {
  const rows = await db.prepare('
    SELECT id, prompt_key, prompt_name, description, is_enabled, updated_at 
    FROM ai_prompts 
    ORDER BY prompt_key
  ').all()
  res.json(rows)
})

// 获取单个提示词详情
router.get('/ai-prompts/:key', authenticate, requireRole('admin'), async (req, res) => {
  const row = await db.prepare('
    SELECT * FROM ai_prompts WHERE prompt_key = $1
  ').get(req.params.key)
  
  if (!row) {
    return res.status(404).json({ code: 404, message: 'Prompt not found' })
  }
  
  res.json(row)
})

// 更新提示词
router.put('/ai-prompts/:key', authenticate, requireRole('admin'), async (req, res) => {
  const { system_prompt, user_prompt, model_params, is_enabled } = req.body
  
  await db.prepare(`
    UPDATE ai_prompts 
    SET system_prompt = $1, 
        user_prompt = $2, 
        model_params = $3,
        is_enabled = $4,
        updated_at = NOW()
    WHERE prompt_key = $5
  `).run(system_prompt, user_prompt, JSON.stringify(model_params), is_enabled, req.params.key)
  
  // 记录日志...
  
  res.json({ message: '更新成功' })
})

// 重置为默认
router.post('/ai-prompts/:key/reset', authenticate, requireRole('admin'), async (req, res) => {
  const defaultPrompt = getDefaultPrompt(req.params.key)
  
  await db.prepare(`
    UPDATE ai_prompts 
    SET system_prompt = $1, 
        user_prompt = $2, 
        model_params = $3,
        updated_at = NOW()
    WHERE prompt_key = $4
  `).run(defaultPrompt.system_prompt, defaultPrompt.user_prompt, 
       JSON.stringify(defaultPrompt.model_params), req.params.key)
  
  res.json({ message: '已恢复默认' })
})

export default router
```

### 2.3 提示词工具函数 (server/src/utils/prompts.js)

```javascript
import { db } from '../db.js'

// 获取提示词并渲染变量
export async function getPrompt(promptKey, variables = {}) {
  const prompt = await db.prepare('
    SELECT * FROM ai_prompts WHERE prompt_key = $1 AND is_enabled = TRUE
  ').get(promptKey)
  
  if (!prompt) {
    // 返回硬编码默认提示词
    return getDefaultPrompt(promptKey)
  }
  
  // 替换变量 ${variableName}
  let userPrompt = prompt.user_prompt
  for (const [key, value] of Object.entries(variables)) {
    userPrompt = userPrompt.replace(new RegExp(`\\$\\{${key}\\}`, 'g'), value)
  }
  
  return {
    systemPrompt: prompt.system_prompt,
    userPrompt: userPrompt,
    modelParams: prompt.model_params || {}
  }
}

// 默认提示词定义
function getDefaultPrompt(key) {
  const defaults = {
    resume_evaluate: {
      systemPrompt: '',
      userPrompt: `你是一位资深HR专家...`,
      modelParams: { max_tokens: 1024 }
    },
    // ... 其他默认提示词
  }
  return defaults[key]
}
```

### 2.4 修改AI函数使用动态提示词

修改 `ai.js` 中的函数，从数据库读取提示词：

```javascript
import { getPrompt } from './prompts.js'

export async function evaluateResume(text) {
  const config = await getActiveConfig()
  if (!config) return { score: 60, reason: 'AI not configured', dimensions: {} }
  
  try {
    // 从数据库获取提示词
    const prompt = await getPrompt('resume_evaluate', { 
      resumeText: text.slice(0, 4000) 
    })
    
    // 使用动态提示词调用AI
    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: prompt.modelParams.max_tokens || config.maxTokens || 1024,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      // ...
    }
    // ...
  }
}
```

---

## Phase 3: 前端配置页面

### 3.1 页面结构 (src/views/admin/AIPromptConfigView.vue)

```vue
<template>
  <div class="ai-prompt-config">
    <h2>AI提示词配置</h2>
    
    <!-- 提示词列表 -->
    <div class="prompt-list">
      <div 
        v-for="prompt in prompts" 
        :key="prompt.prompt_key"
        class="prompt-card"
        :class="{ 'disabled': !prompt.is_enabled }"
      >
        <div class="prompt-header">
          <h3>{{ prompt.prompt_name }}</h3>
          <span class="badge" :class="prompt.is_enabled ? 'active' : 'inactive'">
            {{ prompt.is_enabled ? '启用' : '禁用' }}
          </span>
        </div>
        <p class="description">{{ prompt.description }}</p>
        <div class="prompt-actions">
          <button @click="openEditModal(prompt)">编辑</button>
          <button @click="testPrompt(prompt)">测试</button>
          <button @click="resetPrompt(prompt)">恢复默认</button>
        </div>
      </div>
    </div>
    
    <!-- 编辑弹窗 -->
    <Modal v-if="editingPrompt" @close="closeEditModal">
      <template #header>
        <h3>编辑提示词 - {{ editingPrompt.prompt_name }}</h3>
      </template>
      
      <template #body>
        <div class="form-group">
          <label>系统提示词 (可选)</label>
          <textarea v-model="editForm.system_prompt" rows="3" />
        </div>
        
        <div class="form-group">
          <label>用户提示词模板</label>
          <textarea v-model="editForm.user_prompt" rows="10" />
          <small>可用变量: {{ availableVariables }}</small>
        </div>
        
        <div class="form-group">
          <label>
            <input type="checkbox" v-model="editForm.is_enabled" />
            启用此提示词
          </label>
        </div>
        
        <div class="model-params">
          <h4>模型参数覆盖（可选）</h4>
          <div class="form-row">
            <label>Max Tokens:</label>
            <input type="number" v-model="editForm.model_params.max_tokens" />
          </div>
          <div class="form-row">
            <label>Temperature:</label>
            <input type="number" step="0.1" v-model="editForm.model_params.temperature" />
          </div>
        </div>
      </template>
      
      <template #footer>
        <button @click="savePrompt">保存</button>
        <button @click="closeEditModal">取消</button>
      </template>
    </Modal>
    
    <!-- 测试结果弹窗 -->
    <Modal v-if="testResult" @close="testResult = null">
      <template #header>
        <h3>测试结果</h3>
      </template>
      <template #body>
        <div class="test-input">
          <h4>输入:</h4>
          <pre>{{ testResult.input }}</pre>
        </div>
        <div class="test-output">
          <h4>输出:</h4>
          <pre>{{ testResult.output }}</pre>
        </div>
      </template>
    </Modal>
  </div>
</template>
```

### 3.2 路由配置

```javascript
// router/index.js
{
  path: 'admin/ai-prompts',
  component: () => import('../views/admin/AIPromptConfigView.vue'),
  beforeEnter: requireRole(['admin'])
}
```

---

## Phase 4: 数据库迁移

### 4.1 迁移脚本

```javascript
// server/migrations/add-ai-prompts.js

async function migrate() {
  // 创建表
  await db.exec(`
    CREATE TABLE IF NOT EXISTS ai_prompts (
      id SERIAL PRIMARY KEY,
      prompt_key VARCHAR(50) UNIQUE NOT NULL,
      prompt_name VARCHAR(100) NOT NULL,
      description TEXT,
      system_prompt TEXT,
      user_prompt TEXT NOT NULL,
      variables JSONB DEFAULT '[]',
      model_params JSONB DEFAULT '{}',
      is_enabled BOOLEAN DEFAULT TRUE,
      is_editable BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `)
  
  // 插入默认数据
  await db.exec(`
    INSERT INTO ai_prompts (prompt_key, prompt_name, description, user_prompt, variables) VALUES
    ('resume_evaluate', '简历初评', '首次上传简历时的AI评分', '...', '["resumeText"]'),
    ('resume_re_evaluate', '简历复评', '修改后重新评分', '...', '["resumeText", "previousScore", "previousReason"]'),
    ('resume_modification', '生成修改意见', '告诉学生如何修改简历', '...', '["resumeText", "score"]'),
    ('resume_simple_comment', '生成简单评价', '简短评语', '...', '["resumeText", "score"]'),
    ('job_match', '岗位匹配评估', '简历与岗位匹配度', '...', '["resumeText", "jobTitle", "jobRequirements"]'),
    ('interview_reference', '面试参考生成', '面试官参考问题', '...', '["resumeText", "jobTitle", "jobRequirements"]'),
    ('interview_comment', '面试评语生成', '基于评分生成评语', '...', '["expressionScore", "knowledgeScore", "adaptabilityScore", "professionalismScore"]'),
    ('final_feedback', '最终反馈生成', '综合评价建议', '...', '["resumeScore", "interviewScores", "jobTitles"]')
    ON CONFLICT (prompt_key) DO NOTHING
  `)
}
```

---

## Phase 5: 验证清单

### 5.1 功能验证

- [ ] 管理员可以查看所有AI提示词列表
- [ ] 管理员可以编辑提示词内容
- [ ] 管理员可以启用/禁用提示词
- [ ] 管理员可以恢复默认提示词
- [ ] 管理员可以测试提示词效果
- [ ] AI调用时使用数据库中的提示词
- [ ] 当提示词被禁用时，使用硬编码默认值
- [ ] 变量替换正常工作

### 5.2 性能验证

- [ ] 提示词读取有缓存（可选）
- [ ] 不影响现有AI调用速度

### 5.3 安全验证

- [ ] 只有管理员可以访问提示词配置
- [ ] 提示词内容有长度限制
- [ ] 测试功能不会导致AI费用过高（限制token）

---

## 实施优先级

### 🔴 Phase 1-2: 核心功能（1周内）
1. 创建数据库表和默认数据
2. 实现后端API
3. 实现前端列表和编辑页面

### 🟡 Phase 3-4: 完善功能（第2周）
4. 实现测试功能
5. 实现变量提示和语法高亮
6. 迁移脚本和文档

### 🟢 Phase 5: 优化（可选）
7. 提示词版本历史
8. 导入/导出功能
9. 提示词模板市场

---

## 文件修改清单

### 后端文件
- [ ] `server/src/db.js` - 添加表创建到初始化
- [ ] `server/src/routes/ai-prompts.js` - 新建
- [ ] `server/src/utils/prompts.js` - 新建
- [ ] `server/src/utils/ai.js` - 修改为使用动态提示词
- [ ] `server/src/index.js` - 注册新路由

### 前端文件
- [ ] `src/views/admin/AIPromptConfigView.vue` - 新建
- [ ] `src/router/index.js` - 添加路由
- [ ] `src/components/Layout.vue` - 添加菜单项

### 其他
- [ ] 数据库迁移脚本
- [ ] 操作日志类型添加"修改AI提示词"

---

*计划创建时间: 2026-04-08*
