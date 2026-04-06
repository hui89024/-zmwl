# AI 智能筛选岗位功能设计文档

## 功能概述

学生上传或更新简历后，系统自动调用 AI 分析该简历与所有岗位的匹配度，并在岗位广场卡片上显示匹配分数和推荐标签，帮助学生快速找到适合的岗位。

## 背景与目标

- **背景**：岗位广场可能展示大量岗位，学生难以快速筛选适合自己的岗位
- **目标**：利用 AI 分析简历与岗位的匹配度，提供个性化的岗位推荐
- **成功标准**：学生能在岗位广场直观看到每个岗位的匹配程度

## 数据模型

### 新建表：job_resume_matches

```sql
CREATE TABLE job_resume_matches (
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

CREATE INDEX idx_job_resume_matches_student_id ON job_resume_matches(student_id);
CREATE INDEX idx_job_resume_matches_job_id ON job_resume_matches(job_id);
```

**字段说明：**
- `match_score`: 匹配分数，0-100 的整数
- `match_label`: 根据分数自动生成的推荐标签
  - ≥85%: 强烈推荐
  - 70-84%: 较适合
  - 50-69%: 一般
  - <50%: 不太适合

## 后端 API

### 1. 触发 AI 分析

**POST** `/api/jobs/analyze-matches`

- **权限**：student
- **触发时机**：简历上传/更新后调用
- **功能**：为当前学生分析所有岗位的匹配度
- **流程**：
  1. 获取学生当前激活的简历
  2. 遍历所有活跃岗位
  3. 调用 AI 分析每个岗位的匹配度
  4. 将结果写入 job_resume_matches 表（存在则更新）
- **响应**：`{ analyzed: 10, success: true }`

### 2. 获取岗位列表（含匹配度）

**GET** `/api/jobs?include_matches=true`

- **权限**：student
- **功能**：返回岗位列表，同时包含当前用户的匹配度数据
- **响应示例**：
```json
[
  {
    "id": 1,
    "title": "前端开发工程师",
    "company": "某某科技",
    "match_score": 88,
    "match_label": "强烈推荐",
    "match_reason": "熟练掌握 Vue3 和 React，符合岗位要求"
  }
]
```

## AI Prompt 设计

```javascript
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
```

## 前端设计

### 1. 岗位卡片新增匹配度展示

在岗位卡片顶部或标题旁显示匹配度徽章：

```
┌─────────────────────────────────────┐
│ [强烈推荐] 前端开发工程师    15K-25K │
│  88%                                │
│ 经验:3-5年  学历:本科  地点:北京      │
│ ─────────────────────────────────── │
│ 某某科技有限公司         [投递简历]  │
└─────────────────────────────────────┘
```

**视觉设计：**
- 强烈推荐：绿色主题 `#10b981`
- 较适合：蓝色主题 `#3b82f6`
- 一般：橙色主题 `#f59e0b`
- 不太适合：灰色主题 `#9ca3af`

### 2. 触发时机

**简历上传后自动触发：**
- 在 `ResumeView.vue` 中，简历上传成功后调用 `analyzeMatches()`
- 显示"正在分析岗位匹配度..."的加载提示
- 分析完成后显示"已为您分析 X 个岗位的匹配度"

### 3. 岗位列表排序

- 默认按匹配度降序排列（有匹配度数据的排在前面）
- 无匹配度数据的岗位排在最后

## 触发时机汇总

1. **学生上传新简历后** → 自动触发全部分析
2. **学生更新简历后** → 自动触发全部分析
3. **学生首次进入岗位广场** → 如果有简历但无匹配数据，自动触发分析

## 错误处理

- **AI 调用失败**：记录错误日志，岗位列表正常显示但不显示匹配度
- **部分岗位分析失败**：继续分析其他岗位，失败的不写入数据库
- **学生无简历**：不显示 AI 筛选相关 UI，提示先上传简历

## 性能考虑

- AI 分析是异步操作，不阻塞用户操作
- 分析进度通过 Toast 提示用户
- 数据库查询使用索引优化
- 岗位数量较多时考虑分批处理

## 安全考虑

- 学生只能看到自己的匹配度数据
- API 接口需要 authentication
- AI 调用使用后端配置，不暴露 API Key
