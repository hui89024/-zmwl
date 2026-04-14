# 删除AI评分模块实施计划

> **目标：** 移除系统自动AI评分功能，改为简历上传后等待教师手动打分

---

## 概述

当前系统在学生上传简历后会自动调用AI进行评分（`auto_score`）。本计划将移除这一自动化功能，改为：
- 学生上传简历后，简历评分为空（等待教师评分）
- 教师在"简历评分"页面手动为学生简历打分
- 保留教师使用AI生成评价意见的功能（可选）

---

## 涉及文件清单

### 后端文件
| 文件 | 修改类型 | 说明 |
|------|----------|------|
| `server/src/routes/resumes.js` | 修改 | 移除上传时的AI评分调用 |
| `server/src/utils/ai.js` | 删除部分 | 保留部分函数，删除简历评分相关 |
| `server/src/db.js` | 可选 | 数据库迁移，清理AI评分相关字段 |

### 前端文件
| 文件 | 修改类型 | 说明 |
|------|----------|------|
| `src/views/student/ResumeView.vue` | 修改 | 移除AI评分显示列 |
| `src/views/teacher/ResumeScoresView.vue` | 修改 | 移除AI评分列，调整UI |
| `src/views/teacher/ReviewView.vue` | 修改 | 移除AI匹配度显示 |
| `src/views/student/ScoreView.vue` | 可选 | 调整成绩显示文案 |

---

## Task 1: 修改后端简历上传接口

**文件：** `server/src/routes/resumes.js`

### 步骤 1.1: 移除AI评分函数导入

删除以下导入：
```javascript
import { evaluateResume, reEvaluateResume, generateResumeModification, generateSimpleComment } from '../utils/ai.js'
```

改为只保留需要使用的函数（如果教师仍需要AI生成评价功能）：
```javascript
import { generateResumeModification, generateSimpleComment } from '../utils/ai.js'
```

### 步骤 1.2: 修改简历上传接口（POST /）

**当前逻辑：**
- 提取简历文本后调用 `evaluateResume()` 进行AI评分
- 将AI评分结果保存到 `auto_score` 字段
- 如果是重新上传，调用 `reEvaluateResume()` 进行对比评分

**新逻辑：**
- 不调用任何AI评分函数
- `auto_score` 字段设为 `null`
- `ai_dimensions` 字段设为 `null`
- 保留简历文本提取和存储功能

**修改代码段（约第133-167行）：**

```javascript
// 原代码：
const parsedText = await extractText(tempPath)
let aiResult = await evaluateResume(parsedText)

// 新代码：
const parsedText = await extractText(tempPath)
// AI评分已移除，等待教师手动评分
const autoScore = null
const aiDimensions = null
```

**修改插入数据库部分（约第169-188行）：**

```javascript
// 原代码：
auto_score: aiResult.score,
adjusted_score: aiResult.score,
ai_dimensions: JSON.stringify(aiResult.dimensions || {}),

// 新代码：
auto_score: null,
adjusted_score: null,  // 教师手动评分后再更新
ai_dimensions: null,
```

**修改重新上传部分（约第163-167行）：**

删除二次评分逻辑：
```javascript
// 删除这部分：
if (existingResume.auto_score !== null && existingResume.auto_score !== undefined) {
  const previousDimensions = existingResume.ai_dimensions ? JSON.parse(existingResume.ai_dimensions) : null
  aiResult = await reEvaluateResume(parsedText, existingResume.auto_score, existingResume.ai_suggestion || '', previousDimensions)
}
```

### 步骤 1.3: 清理简历列表查询

**修改 GET / 接口（约第46-57行）：**

当前查询包含AI维度字段，可以简化：
```javascript
// 原查询：
const rows = await db.prepare('SELECT id, file_name, auto_score, adjusted_score, ai_suggestion, status, modification_type, previous_suggestion, ai_dimensions, previous_score, improvement, new_strengths, remaining_issues, new_issues, created_at FROM resumes WHERE student_id = $1 AND status != $2 ORDER BY created_at DESC').all(req.user.id, 'deleted')

// 新查询（可选简化）：
const rows = await db.prepare('SELECT id, file_name, auto_score, adjusted_score, ai_suggestion, status, modification_type, previous_suggestion, created_at FROM resumes WHERE student_id = $1 AND status != $2 ORDER BY created_at DESC').all(req.user.id, 'deleted')
```

注意：`ai_dimensions` 等字段如果不使用，可以在查询中移除，但保留在数据库中。

---

## Task 2: 修改前端学生端简历页面

**文件：** `src/views/student/ResumeView.vue`

### 步骤 2.1: 移除AI评分列显示

**修改表格头部（第64行）：**

```html
<!-- 原代码： -->
<thead><tr><th>文件名</th><th>AI评分</th><th>最终评分</th><th>老师意见</th><th>操作</th></tr></thead>

<!-- 新代码： -->
<thead><tr><th>文件名</th><th>简历评分</th><th>老师意见</th><th>操作</th></tr></thead>
```

### 步骤 2.2: 修改表格数据行

**修改表格内容（第66-84行）：**

```html
<!-- 原代码： -->
<tr v-for="r in list" :key="r.id">
  <td>{{ decodeFileName(r.file_name) }}</td>
  <td><span class="score">{{ r.auto_score ? Number(r.auto_score).toFixed(2) : '-' }}</span></td>
  <td><span class="score">{{ r.adjusted_score ? Number(r.adjusted_score).toFixed(2) : '-' }}</span></td>
  <td>
    <template v-if="hasValidSuggestion(r.ai_suggestion)">
      <button class="btn-link" @click="viewSuggestion(r)">查看意见</button>
    </template>
    <span v-else class="text-muted">-</span>
  </td>
  <td>
    <template v-if="hasValidSuggestion(r.ai_suggestion) && r.ai_suggestion.includes('[需要修改]')">
      <button class="btn-success btn-xs" @click="reuploadFromList(r)">重新上传</button>
    </template>
    <template v-else>
      <button class="btn-danger btn-xs" @click="del(r.id)">删除</button>
    </template>
  </td>
</tr>

<!-- 新代码： -->
<tr v-for="r in list" :key="r.id">
  <td>{{ decodeFileName(r.file_name) }}</td>
  <td>
    <span v-if="r.adjusted_score !== null && r.adjusted_score !== undefined" class="score">
      {{ Number(r.adjusted_score).toFixed(2) }}
    </span>
    <span v-else class="text-muted">待评分</span>
  </td>
  <td>
    <template v-if="hasValidSuggestion(r.ai_suggestion)">
      <button class="btn-link" @click="viewSuggestion(r)">查看意见</button>
    </template>
    <span v-else class="text-muted">-</span>
  </td>
  <td>
    <template v-if="hasValidSuggestion(r.ai_suggestion) && r.ai_suggestion.includes('[需要修改]')">
      <button class="btn-success btn-xs" @click="reuploadFromList(r)">重新上传</button>
    </template>
    <template v-else>
      <button class="btn-danger btn-xs" @click="del(r.id)">删除</button>
    </template>
  </td>
</tr>
```

### 步骤 2.3: 修改上传提示文字

**修改第39行：**

```html
<!-- 原代码： -->
<div class="upload-note">最终评分以模拟面试以后为准</div>

<!-- 新代码： -->
<div class="upload-note">上传后等待教师评分</div>
```

---

## Task 3: 修改教师端简历评分页面

**文件：** `src/views/teacher/ResumeScoresView.vue`

### 步骤 3.1: 移除AI评分排序选项

**修改第22-27行：**

```html
<!-- 原代码： -->
<select class="input" v-model="sortKey" @change="handleSortChange">
  <option value="adjusted_score">按最终得分</option>
  <option value="auto_score">按AI评分</option>
  <option value="real_name">按姓名</option>
  <option value="created_at">按上传时间</option>
</select>

<!-- 新代码： -->
<select class="input" v-model="sortKey" @change="handleSortChange">
  <option value="adjusted_score">按最终得分</option>
  <option value="real_name">按姓名</option>
  <option value="created_at">按上传时间</option>
</select>
```

### 步骤 3.2: 移除表格AI评分列

**修改表格头部（第42-50行）：**

```html
<!-- 原代码： -->
<thead>
  <tr>
    <th class="rank-col">排名</th>
    <th>姓名</th>
    <th>查看简历</th>
    <th>AI评分</th>
    <th>最终得分</th>
    <th>修改状态</th>
    <th>操作</th>
  </tr>
</thead>

<!-- 新代码： -->
<thead>
  <tr>
    <th class="rank-col">排名</th>
    <th>姓名</th>
    <th>查看简历</th>
    <th>简历评分</th>
    <th>修改状态</th>
    <th>操作</th>
  </tr>
</thead>
```

### 步骤 3.3: 修改表格数据行

**修改第53-109行，移除AI评分显示：**

```html
<!-- 原代码： -->
<tr v-for="(r, index) in paginatedData" :key="r.resume_id">
  <td class="rank-col">
    <span class="rank-badge" :class="getRankClass((currentPage - 1) * pageSize + index + 1)">
      {{ (currentPage - 1) * pageSize + index + 1 }}
    </span>
  </td>
  <td>{{ r.real_name || '-' }}</td>
  <td>
    <a href="javascript:void(0)" class="link" @click="viewResume(r)">查看简历</a>
  </td>
  <td>
    <span class="score-badge" :class="getScoreClass(r.auto_score)">
      {{ formatScore(r.auto_score) }}
    </span>
  </td>
  <td>
    <div class="editable-cell">
      ...
    </div>
  </td>
  ...
</tr>

<!-- 新代码： -->
<tr v-for="(r, index) in paginatedData" :key="r.resume_id">
  <td class="rank-col">
    <span class="rank-badge" :class="getRankClass((currentPage - 1) * pageSize + index + 1)">
      {{ (currentPage - 1) * pageSize + index + 1 }}
    </span>
  </td>
  <td>{{ r.real_name || '-' }}</td>
  <td>
    <a href="javascript:void(0)" class="link" @click="viewResume(r)">查看简历</a>
  </td>
  <td>
    <div class="editable-cell">
      <template v-if="editingId === r.resume_id">
        <input
          type="number"
          v-model.number="editScore"
          class="edit-input"
          min="0"
          max="100"
          @blur="saveScore(r)"
          @keyup.enter="saveScore(r)"
          @keyup.esc="cancelEdit"
          ref="editInputRef"
        />
      </template>
      <template v-else>
        <span v-if="r.adjusted_score !== null && r.adjusted_score !== undefined" class="final-score" :class="getScoreClass(r.adjusted_score)">
          {{ formatScore(r.adjusted_score) }}
        </span>
        <span v-else class="text-muted">待评分</span>
        <button class="btn-edit" @click="startEdit(r)">
          {{ r.adjusted_score !== null && r.adjusted_score !== undefined ? '修改' : '评分' }}
        </button>
      </template>
    </div>
  </td>
  ...
</tr>
```

### 步骤 3.4: 修改评价弹窗

**修改弹窗中的分数显示（第149-172行）：**

移除AI评分显示行：
```html
<!-- 原代码： -->
<div class="score-info-row">
  <div class="score-item">
    <label>AI评分：</label>
    <span class="score-badge" :class="getScoreClass(currentResume?.auto_score)">
      {{ formatScore(currentResume?.auto_score) }}
    </span>
  </div>
  <div class="score-item">
    <label>最终得分：</label>
    <input ... />
  </div>
  ...
</div>

<!-- 新代码： -->
<div class="score-info-row">
  <div class="score-item">
    <label>简历评分：</label>
    <input
      type="number"
      v-model.number="modalScore"
      class="score-input-inline"
      min="0"
      max="100"
    />
  </div>
  <div class="score-item">
    <button class="btn-outline" @click="openResumeFromModal">
      查看简历
    </button>
  </div>
</div>
```

### 步骤 3.5: 修改默认排序

**修改第287行：**

```javascript
// 原代码：
const sortKey = ref('adjusted_score')

// 新代码（如果希望按上传时间排序）：
const sortKey = ref('created_at')
```

### 步骤 3.6: 修改导出CSV

**修改第624行：**

```javascript
// 原代码：
const headers = ['排名', '姓名', '用户名', 'AI评分', '最终得分', '老师意见', '上传日期']

// 新代码：
const headers = ['排名', '姓名', '用户名', '简历评分', '老师意见', '上传日期']
```

---

## Task 4: 修改投递复核页面

**文件：** `src/views/teacher/ReviewView.vue`

### 步骤 4.1: 移除AI匹配度列

**修改表格头部（第64-107行）：**

删除AI匹配度和AI建议列：
```html
<!-- 原代码： -->
<th @click="toggleSort('ai_match_score')" class="sortable">
  匹配度
  <span class="sort-icon" :class="getSortClass('ai_match_score')">
    {{ getSortIcon('ai_match_score') }}
  </span>
</th>
<th>AI建议</th>

<!-- 删除这两列 -->
```

### 步骤 4.2: 移除表格中的AI相关显示

**修改表格行（第110-158行）：**

删除匹配度和AI建议单元格：
```html
<!-- 删除这部分： -->
<td>
  <span v-if="a.ai_match_score !== null && a.ai_match_score !== undefined" class="score-badge" :class="getScoreClass(a.ai_match_score)">
    {{ a.ai_match_score }}%
  </span>
  <span v-else class="text-muted">-</span>
</td>
<td class="suggestion-cell">
  <button v-if="a.ai_suggestion || a.resume_ai_suggestion" class="btn-link" @click="viewSuggestion(a)">
    查看
  </button>
  <span v-else class="text-muted">-</span>
</td>
```

### 步骤 4.3: 修改AI建议弹窗（可选保留或删除）

如果选择完全删除AI功能，删除第191-228行的AI建议弹窗。

---

## Task 5: 清理后端AI工具函数

**文件：** `server/src/utils/ai.js`

### 步骤 5.1: 删除简历评分相关函数

删除以下函数：
- `evaluateResume()` - 简历初评
- `reEvaluateResume()` - 简历二次评分

保留以下函数（如果教师仍需要AI辅助功能）：
- `generateInterviewReference()` - 面试参考生成
- `generateFinalFeedback()` - 最终反馈生成
- `evaluateJobMatch()` - 岗位匹配评估（如果投递复核需要）
- `generateInterviewComment()` - 面试评语生成
- `generateResumeModification()` - 简历修改意见生成（教师评价用）
- `generateSimpleComment()` - 简单评价生成（教师评价用）
- `getActiveConfig()` - 获取AI配置
- `createAIClient()` - 创建AI客户端
- `testAIConnection()` - 测试AI连接

---

## Task 6: 更新数据库（可选）

**文件：** `server/src/db.js`

如果希望清理数据库中不再使用的AI评分数据，可以添加一个迁移：

```javascript
// 在 runMigrations 函数中添加：
// 清除历史AI评分数据（如果需要）
await client.query(`
  UPDATE resumes 
  SET auto_score = NULL, 
      ai_dimensions = NULL,
      previous_score = NULL,
      improvement = NULL,
      new_strengths = NULL,
      remaining_issues = NULL,
      new_issues = NULL
`)
```

**注意：** 此操作会清除所有历史AI评分数据，请谨慎执行。

---

## 测试清单

### 功能测试
- [ ] 学生上传新简历，不触发AI评分
- [ ] 学生查看简历列表，显示"待评分"状态
- [ ] 教师查看简历评分页面，看不到AI评分列
- [ ] 教师可以为简历手动打分
- [ ] 学生能看到教师打的分数
- [ ] 投递复核页面不显示AI匹配度

### 回归测试
- [ ] 简历上传功能正常
- [ ] 简历下载功能正常
- [ ] 简历删除功能正常
- [ ] 教师评价功能正常
- [ ] 成绩计算功能正常（使用教师评分）

---

## 实施顺序

1. **Task 1** - 修改后端上传接口（核心）
2. **Task 2** - 修改学生端页面
3. **Task 3** - 修改教师端简历评分页面
4. **Task 4** - 修改投递复核页面
5. **Task 5** - 清理后端AI函数
6. **Task 6** - 数据库清理（可选）

---

## 回滚方案

如需回滚，需要：
1. 恢复 `server/src/routes/resumes.js` 的AI评分调用
2. 恢复前端页面的AI评分显示列
3. 恢复 `server/src/utils/ai.js` 的评分函数

注意：回滚后新上传的简历不会有AI评分，只有历史数据保留。
