# 就业模拟系统（职面未来）设计方案

> 设计日期：2026-04-04  
> 方案版本：v1.0

---

## 1. 项目背景与目标

本系统为学生提供从简历上传、岗位浏览、模拟投递到模拟面试的完整就业模拟流程。教师通过系统对学生简历和面试表现进行评分，最终自动计算学生的综合成绩。管理员负责系统用户管理和岗位配置。

### 1.1 核心业务流程

1. **管理员**配置模拟招聘岗位（仿 Boss 直聘字段）。
2. **学生**上传 PDF/Word 简历，系统自动提取文本并由 AI 评估简历基础分。
3. **学生**浏览岗位并发起模拟投递（同时最多投递 5 个岗位）。
4. **AI**根据简历与岗位的匹配度给出建议（建议通过/建议不通过）。
5. **教师/管理员**对投递进行人工复核，决定最终通过与否。
6. **教师**对已通过投递的学生进行线下模拟面试，并在系统中按四个维度打分。
7. **系统**自动计算综合成绩：简历评分×30% + 面试平均分×70%。
8. **AI**生成针对每位学生的综合评语与改进建议。

### 1.2 角色说明

| 角色 | 权限 |
|---|---|
| 学生 | 上传简历、浏览岗位、发起投递、查看自己的综合成绩 |
| 教师 | 复核投递、为任意学生面试评分（需学生已投递）、查看所有学生成绩 |
| 管理员 | 创建用户、管理岗位、查看所有学生成绩 |

---

## 2. 技术架构

### 2.1 整体架构

采用前后端分离架构：

- **前端**：Vue 3 + Vue Router + 原生 CSS（基于现有项目扩展）
- **后端**：Node.js + Express + `better-sqlite3`
- **文件存储**：后端本地文件系统 `uploads/` 目录，按用户 ID 分文件夹存储简历
- **AI 能力**：后端通过 `anthropic` SDK 调用 Claude API（或其他 LLM API），Prompt 在后端组装
- **认证方式**：JWT（`jsonwebtoken`），Token 存储于前端 `localStorage`

### 2.2 文档解析方案

- **PDF**：`pdf-parse`
- **Word（.doc/.docx）**：`mammoth`

在后端完成解析，提取纯文本后送入 AI 评分和匹配流程。

---

## 3. 数据库设计

### 3.1 表结构

#### users（用户表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 用户唯一 ID |
| username | TEXT UNIQUE | 登录账号 |
| password_hash | TEXT | bcrypt 加密后的密码 |
| role | TEXT | 角色：`student` / `teacher` / `admin` |
| real_name | TEXT | 真实姓名 |
| created_at | DATETIME | 创建时间 |

#### resumes（简历表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 简历 ID |
| student_id | INTEGER FK | 所属学生 |
| file_path | TEXT | 文件存储路径 |
| file_name | TEXT | 原始文件名 |
| parsed_text | TEXT | 解析后的纯文本 |
| auto_score | REAL | AI 自动评分（0-100） |
| adjusted_score | REAL | 教师调整后的最终简历分（默认等于 auto_score） |
| teacher_comment | TEXT | 教师调整时的备注 |
| status | TEXT | 状态：`active` / `deleted` |
| created_at | DATETIME | 创建时间 |

#### jobs（岗位表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 岗位 ID |
| title | TEXT | 岗位名称 |
| company | TEXT | 公司名称 |
| category | TEXT | 岗位分类（如技术、市场、运营） |
| description | TEXT | 岗位职责 |
| requirements | TEXT | 任职要求 |
| location | TEXT | 工作地点 |
| salary_range | TEXT | 薪资范围 |
| headcount | INTEGER | 招聘人数 |
| experience_required | TEXT | 经验要求 |
| education_required | TEXT | 学历要求 |
| admin_id | INTEGER FK | 创建人（管理员） |
| is_active | INTEGER | 是否上架（1=是，0=否） |
| created_at | DATETIME | 创建时间 |

#### applications（投递表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 投递 ID |
| student_id | INTEGER FK | 学生 ID |
| job_id | INTEGER FK | 岗位 ID |
| resume_id | INTEGER FK | 关联简历 ID |
| ai_match_score | REAL | AI 匹配度评分（0-100） |
| ai_suggestion | TEXT | AI 评估建议 |
| reviewer_id | INTEGER FK | 复核人 ID |
| final_status | TEXT | 状态：`待审核` / `建议通过` / `建议不通过` / `已通过` / `未通过` / `已撤回` |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

#### interviews（面试记录表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 面试记录 ID |
| student_id | INTEGER FK | 学生 ID |
| teacher_id | INTEGER FK | 评分教师 ID |
| expression_score | REAL | 表达能力（25%） |
| knowledge_score | REAL | 专业知识（25%） |
| adaptability_score | REAL | 应变能力（25%） |
| professionalism_score | REAL | 职业素养（25%） |
| total_score | REAL | 面试总分（四项平均分） |
| ai_reference | TEXT | AI 生成的面试参考建议 |
| comment | TEXT | 教师评语 |
| created_at | DATETIME | 创建时间 |

#### final_scores（综合成绩表）
| 字段 | 类型 | 说明 |
|---|---|---|
| id | INTEGER PK | 记录 ID |
| student_id | INTEGER FK | 学生 ID |
| resume_score | REAL | 最终简历分 |
| interview_avg_score | REAL | 所有面试平均分 |
| final_score | REAL | 综合成绩 = resume_score×0.3 + interview_avg_score×0.7 |
| ai_feedback | TEXT | AI 综合评语与改进建议 |
| generated_at | DATETIME | 生成时间 |

---

## 4. 核心模块设计

### 4.1 用户认证模块

- **注册**：仅管理员可在后台创建用户。学生和教师由管理员分配账号和初始密码，首次登录后强制修改密码。
- **登录**：用户名 + 密码验证，成功后返回 JWT Token 及角色信息。
- **路由隔离**：前端根据 `role` 渲染不同侧边栏菜单，后端通过 JWT 中间件校验权限。

### 4.2 简历管理模块（学生端）

1. 学生上传 PDF 或 Word（最大 10MB）。
2. 后端保存文件并提取纯文本。
3. 调用 Claude API 进行 AI 自动评分，结果写入 `auto_score`。
4. 教师在面试评分页可查看简历，并调整最终简历分 `adjusted_score`（默认=auto_score）。
5. 学生可有多份简历记录，但系统默认以最新上传的有效简历用于投递和评分。

### 4.3 岗位管理模块（管理员端）

管理员可增删改查岗位，字段覆盖 Boss 直聘核心信息：岗位名称、公司名称、分类、工作地点、薪资、招聘人数、经验/学历要求、岗位职责、任职要求、上下架状态。

### 4.4 模拟投递模块

#### 投递限制
- 每个学生**同时最多投递 5 个岗位**（`待审核`、`建议通过`、`建议不通过`、`已通过` 状态计入限制；`已撤回` 和 `未通过` 不计入）。
- 每次投递必须绑定当前最新的有效简历。

#### 状态流转
```
投递成功 → 待审核
              ↓
        [Claude AI 评估]
              ↓
    建议通过  ←────→  建议不通过
              ↓
      [教师/管理员人工复核]
              ↓
    已通过    ←────→  未通过
```

#### 撤销/修改规则
- 在 `待审核`、`建议通过`、`建议不通过` 状态下，学生可**撤销投递**，释放名额。
- 学生可以重新选择岗位/简历再次发起投递。

#### AI 匹配评估
AI 根据简历文本 + 岗位要求，输出匹配度分数和评估建议，供教师复核参考。

### 4.5 面试评分模块（教师端）

#### 评分前提
只有存在至少一条 `已通过` 投递记录的学生，教师才能为其打分。评分时教师可在同页面查看学生简历和投递岗位信息。

#### 评分维度
| 维度 | 权重 |
|---|---|
| 表达能力 | 25% |
| 专业知识 | 25% |
| 应变能力 | 25% |
| 职业素养 | 25% |

`total_score = (expression + knowledge + adaptability + professionalism) / 4`

#### AI 面试助手
教师点击"AI 参考"后，Claude 根据学生简历和投递岗位生成：
- 推荐提问方向
- 评价参考要点

#### 多次面试
一个学生可有多条面试记录，最终面试成绩取所有 `total_score` 的平均值。

### 4.6 综合成绩计算模块

#### 触发时机
每次保存或更新面试评分时，自动触发综合成绩重算。

#### 公式
```
interview_avg = AVG(interviews.total_score)
resume_final = resumes.adjusted_score
final_score = resume_final * 0.3 + interview_avg * 0.7
```

#### AI 综合评语
综合成绩更新后，Claude 根据简历评分、面试各维度得分、投递岗位信息，自动生成综合评价和改进建议。

---

## 5. AI Prompt 策略

所有 AI 调用统一由后端封装，返回结果需做格式校验和容错处理。

| 功能 | 输入 | 输出格式 |
|---|---|---|
| 简历自动评分 | 简历纯文本 | JSON: `{ "score": number, "reason": string }` |
| 岗位匹配评估 | 简历文本 + 岗位要求 | JSON: `{ "match_score": number, "suggestion": string, "pass_recommendation": boolean }` |
| AI 面试助手 | 简历文本 + 岗位信息 | Markdown 文本（提问方向 + 评价要点） |
| 综合评语 | 简历分 + 面试维度分 + 岗位信息 | Markdown 文本（评价 + 建议） |

---

## 6. API 接口清单

### 认证
- `POST /api/auth/login`
- `GET  /api/auth/me`
- `POST /api/auth/change-password`

### 用户管理（管理员）
- `GET    /api/users`
- `POST   /api/users`
- `PUT    /api/users/:id`
- `DELETE /api/users/:id`

### 简历（学生）
- `GET    /api/resumes`
- `POST   /api/resumes`（multipart/form-data，同步触发 AI 评分）
- `GET    /api/resumes/:id`
- `DELETE /api/resumes/:id`

### 岗位（管理员 CRUD，全员只读）
- `GET    /api/jobs`
- `POST   /api/jobs`
- `PUT    /api/jobs/:id`
- `DELETE /api/jobs/:id`

### 投递（学生）
- `GET  /api/applications`
- `POST /api/applications`
- `POST /api/applications/:id/withdraw`
- `POST /api/applications/:id/reapply`

### 投递复核（教师/管理员）
- `GET  /api/applications/review`
- `POST /api/applications/:id/review`

### 面试评分（教师）
- `GET  /api/interviews/eligible-students`
- `POST /api/interviews/ai-reference`
- `POST /api/interviews`
- `GET  /api/interviews/student/:id`

### 综合成绩
- `GET /api/scores/my`（学生）
- `GET /api/scores`（教师/管理员）

---

## 7. 前端页面清单

| 页面路径 | 角色 | 说明 |
|---|---|---|
| `/login` | 全部 | 登录页 |
| `/student/resume` | 学生 | 简历上传与管理 |
| `/student/jobs` | 学生 | 岗位广场（筛选/投递） |
| `/student/applications` | 学生 | 我的投递记录 |
| `/student/score` | 学生 | 综合成绩查询 |
| `/teacher/review` | 教师 | 投递复核列表 |
| `/teacher/interview` | 教师 | 面试评分 |
| `/teacher/scores` | 教师 | 全班成绩查看 |
| `/admin/users` | 管理员 | 用户管理 |
| `/admin/jobs` | 管理员 | 岗位管理 |
| `/admin/scores` | 管理员 | 成绩总览 |

---

## 8. 错误处理与测试策略

### 8.1 统一错误处理
- 后端：Express 统一错误中间件，返回 `{ code: number, message: string }`
- 前端：Axios 拦截器统一处理 401/403/500 并提示用户

### 8.2 文件上传限制
- 仅允许 `.pdf`、`.doc`、`.docx`
- 单文件最大 10MB
- 超限时前端预校验 + 后端二次校验

### 8.3 测试策略
- **后端单元测试**：投递 5 条限制逻辑、成绩计算公式、JWT 鉴权中间件
- **前端表单校验**：投递表单、评分表单的非空和范围校验

---

## 9. 环境变量

后端启动需要以下环境变量：

| 变量名 | 说明 |
|---|---|
| `PORT` | 后端服务端口，默认 3001 |
| `JWT_SECRET` | JWT 签名密钥 |
| `ANTHROPIC_API_KEY` | Claude API Key（用于 AI 功能） |
| `UPLOAD_DIR` | 简历上传目录，默认 `./uploads` |
