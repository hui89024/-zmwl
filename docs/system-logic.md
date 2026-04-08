# 职面未来 - 就业模拟系统完整逻辑文档

## 一、系统概述

**系统名称**：职面未来——就业模拟系统  
**技术栈**：Vue 3 + Vite + Express.js + PostgreSQL + MinIO  
**用户角色**：学生、教师、管理员、面试官

---

## 二、数据库结构

### 2.1 核心数据表

| 表名 | 说明 | 核心字段 |
|------|------|----------|
| `users` | 用户表 | id, username, password_hash, role, real_name, major, skills等 |
| `resumes` | 简历表 | student_id, file_path, object_name, auto_score, adjusted_score, ai_suggestion, status, modification_type |
| `jobs` | 岗位表 | title, company, category, description, requirements, headcount, is_active |
| `applications` | 投递表 | student_id, job_id, resume_id, final_status, ai_match_score, interview_teacher_id, interview_time, signed_in |
| `interviews` | 面试评分表 | student_id, teacher_id, job_id, expression_score, knowledge_score, adaptability_score, professionalism_score, total_score, comment |
| `final_scores` | 最终成绩表 | student_id, resume_score, interview_avg_score, final_score |
| `operation_logs` | 操作日志表 | user_id, action, target_type, target_id, details(JSONB) |
| `ai_configs` | AI配置表 | base_url, api_key, model, provider, is_active |
| `interview_locations` | 面试地点表 | name |

### 2.2 关键字段说明

**resumes.modification_type**：
- `active` - 正常/已评价
- `student_modified` - 学生主动修改（需重新评价）
- `suggestion_modified` - 按意见修改（需重新评价）

**applications.final_status**：
- `待审核` → `建议通过`/`建议不通过` → `已通过`/`未通过`
- `已撤回`（学生主动撤回）

---

## 三、用户角色与权限

### 3.1 角色功能矩阵

| 功能模块 | 学生 | 教师 | 面试官 | 管理员 |
|----------|------|------|--------|--------|
| **简历管理** | 上传/删除/查看 | 查看/评分/评价 | - | 查看/评分/评价 |
| **岗位浏览** | 查看/投递 | 查看 | - | 增删改查 |
| **投递管理** | 投递/撤回 | 审核/分配面试 | - | 全部权限 |
| **面试评分** | 查看成绩 | 评分/评语 | 评分/评语 | 全部权限 |
| **最终成绩** | 查看 | 查看 | - | 查看/导出 |
| **签到** | 扫码签到 | 查看签到情况 | - | 生成签到码 |
| **系统配置** | - | - | - | AI配置/欢迎语 |
| **用户管理** | 修改密码 | 修改密码 | 修改密码 | 增删改查 |
| **操作日志** | - | - | - | 查看/导出 |

### 3.2 路由权限控制

```javascript
// 前端路由守卫
function requireRole(roles) {
  return (to, from) => {
    const r = localStorage.getItem('role')
    if (!r) return '/login'
    if (!roles.includes(r)) return '/login'
  }
}
```

---

## 四、核心业务流程

### 4.1 简历管理流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  首次上传   │────▶│ AI自动评分  │────▶│ 教师评价   │
│  (学生)     │     │ (GPT/Claude)│     │ (评分+意见) │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
            ┌──────────────────────────────────┘
            ▼
     ┌─────────────┐     ┌─────────────┐
     │  需要修改   │◀────│ 学生查看意见 │
     │  [需要修改] │     │            │
     └──────┬──────┘     └─────────────┘
            │
            ▼
     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
     │  重新上传   │────▶│ 清空原意见  │────▶│ 教师重新评价│
     │ (带修改类型)│     │ 保留修改历史 │     │            │
     └─────────────┘     └─────────────┘     └─────────────┘
```

**关键逻辑**：
1. 首次上传：AI评分，ai_suggestion为空
2. 教师评价后：学生可看到"查看意见"按钮
3. 如需修改：学生点击"重新上传"，选择新文件
4. 重新上传：清空ai_suggestion，设置modification_type
5. 二次评分：AI对比新旧简历，给出改进建议
6. 教师重新评价：恢复"查看意见"

### 4.2 岗位投递流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  浏览岗位   │────▶│ AI匹配推荐  │────▶│ 确认投递   │
│            │     │ (简历vs岗位) │     │ (选择简历) │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
            ┌──────────────────────────────────┘
            ▼
     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
     │  待审核     │────▶│ 教师审核    │────▶│ 建议通过/  │
     │            │     │            │     │ 建议不通过 │
     └─────────────┘     └─────────────┘     └──────┬──────┘
                                                    │
                          ┌─────────────────────────┘
                          ▼
                   ┌─────────────┐     ┌─────────────┐
                   │  已通过     │────▶│ 分配面试官  │
                   │  (可面试)   │     │ 面试时间地点│
                   └─────────────┘     └─────────────┘
```

**投递状态流转**：
```
待审核 ──▶ 建议通过 ──▶ 已通过 ──▶ 可面试
    │          │
    ▼          ▼
 已撤回    建议不通过 ──▶ 未通过
```

### 4.3 面试评分流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  签到确认   │────▶│ 面试进行   │────▶│ 维度评分   │
│  (学生扫码) │     │            │     │ 4个维度    │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
            ┌──────────────────────────────────┘
            ▼
     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
     │ AI生成评语  │◀────│ 教师评语    │     │ 计算总分    │
     │ (可选)      │     │ (可选)      │     │ 加权平均    │
     └─────────────┘     └─────────────┘     └──────┬──────┘
                                                    │
                          ┌─────────────────────────┘
                          ▼
                   ┌─────────────┐     ┌─────────────┐
                   │ 更新最终成绩 │────▶│ 学生查看    │
                   │ 简历30%+面试70%│    │ 综合成绩    │
                   └─────────────┘     └─────────────┘
```

**评分维度**：
- 形象仪表 (expression_score) 25%
- 知识技能 (knowledge_score) 25%
- 应变沟通 (adaptability_score) 25%
- 职业素养 (professionalism_score) 25%

**总分计算**：
```
total_score = 四个维度平均分
final_score = resume_score * 0.3 + interview_max_score * 0.7
```

### 4.4 签到流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ 生成签到码  │────▶│ 展示二维码  │────▶│ 学生扫码    │
│ (管理员)    │     │ (Admin)     │     │ (Student)   │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
            ┌──────────────────────────────────┘
            ▼
     ┌─────────────┐     ┌─────────────┐
     │ 单日单面试  │────▶│ 自动签到    │
     │            │     │ 标记signed_in│
     └─────────────┘     └─────────────┘
            │
            ▼
     ┌─────────────┐     ┌─────────────┐
     │ 单日多面试  │────▶│ 选择面试    │
     │            │     │ 确认签到    │
     └─────────────┘     └─────────────┘
```

---

## 五、AI功能模块

### 5.1 AI配置

支持两种Provider：
- **OpenAI**：GPT-3.5-turbo, GPT-4 等
- **Anthropic**：Claude-3 系列

配置项：base_url, api_key, model, temperature, max_tokens

### 5.2 AI应用场景

| 场景 | 输入 | 输出 | 使用角色 |
|------|------|------|----------|
| 简历初评 | 简历文本 | 分数(0-100) + 评价理由 | 系统自动 |
| 简历复评 | 新旧简历+旧评分 | 改进分析 + 新评分 | 系统自动 |
| 岗位匹配 | 简历+岗位描述 | 匹配分数 + 建议 | 系统自动 |
| 生成修改意见 | 简历文本 | 具体修改建议 | 教师辅助 |
| 生成评语 | 简历文本 | 30字内评价 | 教师辅助 |
| 面试参考 | 简历+岗位 | 面试问题建议 | 面试官辅助 |
| 面试评语 | 面试表现 | 综合评语 | 面试官辅助 |

### 5.3 AI评分维度（简历）

```javascript
{
  "format": 分数,        // 格式规范
  "completeness": 分数,  // 内容完整
  "logic": 分数,         // 逻辑清晰
  "experience": 分数,    // 经历匹配
  "bonus": 分数          // 加分项
}
```

---

## 六、操作日志系统

### 6.1 记录的操作类型

**用户管理**：
- 用户登录、添加/修改/删除用户、清空用户数据、修改密码

**简历管理**：
- 上传简历、重新上传简历、删除简历、修改简历评分、撤销简历评价

**岗位投递**：
- 投递岗位、撤回投递、投递审核通过/拒绝

**面试管理**：
- 面试评分、分配面试教师、面试签到、AI生成面试参考、AI生成面试评语

**系统配置**：
- 添加/修改/删除岗位、添加/删除面试地点、修改AI配置、修改欢迎语

### 6.2 日志字段

```javascript
{
  userId: 操作人ID,
  username: 操作人账号,
  role: 操作人角色,
  action: 操作类型,
  targetType: 操作对象类型,
  targetId: 对象ID,
  targetName: 对象名称,
  details: { 详细数据 },
  ipAddress: IP地址,
  userAgent: 浏览器信息,
  created_at: 时间
}
```

---

## 七、API接口清单

### 7.1 认证模块 (/api/auth)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | /login | 登录 | 公开 |
| GET | /me | 获取当前用户 | 任意登录 |
| POST | /change-password | 修改密码 | 任意登录 |
| POST | /first-change-password | 首次修改密码 | 任意登录 |

### 7.2 用户管理 (/api/admin/users)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 获取用户列表 | admin |
| POST | / | 添加用户 | admin |
| PUT | /:id | 修改用户 | admin |
| DELETE | /:id | 删除用户 | admin |
| POST | /clear | 清空非管理员用户 | admin |

### 7.3 简历管理 (/api/resumes)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 我的简历列表 | student |
| GET | /all | 所有简历列表 | teacher/admin |
| GET | /:id/download | 获取下载链接 | 任意登录 |
| POST | / | 上传简历 | student |
| DELETE | /:id | 删除简历 | student |
| POST | /:id/score | 修改简历分数 | teacher/admin |
| PUT | /:id/suggestion | 修改评价 | teacher/admin |
| PUT | /:id/modification-type | 修改状态 | teacher/admin |
| POST | /:id/ai-suggestion | AI生成评价 | teacher/admin |
| POST | /:id/revoke-evaluation | 撤销评价 | teacher/admin |

### 7.4 岗位管理 (/api/jobs)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 岗位列表 | 任意登录 |
| GET | /:id | 岗位详情 | 任意登录 |
| POST | / | 添加岗位 | admin |
| PUT | /:id | 修改岗位 | admin |
| DELETE | /:id | 删除岗位 | admin |

### 7.5 投递管理 (/api/applications)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /my | 我的投递 | student |
| GET | / | 所有投递 | teacher/admin |
| POST | / | 投递岗位 | student |
| PUT | /:id/withdraw | 撤回投递 | student |
| PUT | /:id/review | 审核投递 | teacher/admin |
| PUT | /:id/interview | 分配面试 | teacher/admin |

### 7.6 面试管理 (/api/interviews)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /my | 我的面试评分 | student |
| GET | / | 面试列表 | teacher/admin/interviewer |
| GET | /student/:studentId | 学生面试记录 | teacher/admin |
| POST | / | 添加面试评分 | teacher/admin/interviewer |
| PUT | /:id | 修改面试评分 | 原评分人 |
| DELETE | /:id | 删除面试评分 | admin |
| POST | /:id/ai-reference | AI生成参考 | teacher/admin/interviewer |
| POST | /:id/ai-comment | AI生成评语 | teacher/admin/interviewer |

### 7.7 成绩管理 (/api/scores)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /my | 我的成绩 | student |
| GET | / | 所有成绩 | teacher/admin |
| PUT | /:studentId/resume-score | 修改简历成绩 | teacher/admin |

### 7.8 签到管理 (/api/signin)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /qr | 获取签到二维码 | admin |
| POST | /verify | 学生签到 | student |
| GET | /students | 签到情况 | admin/teacher |

### 7.9 系统配置

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | /api/welcome-config | 获取欢迎语 | 任意登录 |
| PUT | /api/welcome-config | 修改欢迎语 | admin |
| GET | /api/admin/ai-config | 获取AI配置 | admin |
| POST | /api/admin/ai-config | 保存AI配置 | admin |
| POST | /api/admin/ai-config/test | 测试AI连接 | admin |

### 7.10 操作日志 (/api/logs)

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | / | 日志列表 | admin |
| GET | /actions | 获取操作类型 | admin |
| DELETE | /cleanup | 清理旧日志 | admin |
| GET | /export | 导出日志 | admin |

---

## 八、前端架构

### 8.1 项目结构

```
src/
├── components/
│   ├── Layout.vue          # 主布局组件
│   ├── PdfViewer.vue       # PDF预览组件
│   └── Modal.vue           # 弹窗组件
├── views/
│   ├── LoginView.vue       # 登录页
│   ├── ChangePasswordView.vue  # 修改密码
│   ├── student/            # 学生端
│   │   ├── ResumeView.vue  # 简历管理
│   │   ├── JobsView.vue    # 浏览岗位
│   │   ├── ApplicationsView.vue  # 我的投递
│   │   ├── InterviewView.vue     # 我的面试
│   │   ├── ScoreView.vue   # 我的成绩
│   │   ├── SignInView.vue  # 扫码签到
│   │   └── HelpView.vue    # 帮助
│   ├── teacher/            # 教师端
│   │   ├── ReviewView.vue  # 投递审核
│   │   ├── InterviewView.vue     # 面试评分
│   │   ├── ScoresView.vue  # 成绩查看
│   │   ├── ResumeScoresView.vue  # 简历评分
│   │   └── HelpView.vue
│   ├── admin/              # 管理员端
│   │   ├── UsersView.vue   # 用户管理
│   │   ├── JobsView.vue    # 岗位管理
│   │   ├── ScoresView.vue  # 成绩管理
│   │   ├── InterviewsView.vue    # 面试管理
│   │   ├── SignInView.vue  # 签到管理
│   │   ├── AIConfigView.vue      # AI配置
│   │   ├── WelcomeConfigView.vue # 欢迎语
│   │   ├── LogsView.vue    # 操作日志
│   │   └── HelpView.vue
│   └── interviewer/        # 面试官端
│       ├── ScoresView.vue  # 面试评分
│       └── HelpView.vue
├── router/
│   └── index.js            # 路由配置
├── utils/
│   └── request.js          # HTTP请求封装
└── main.js                 # 入口文件
```

### 8.2 路由懒加载

```javascript
// 动态导入实现代码分割
const ResumeView = () => import('../views/student/ResumeView.vue')
const JobsView = () => import('../views/student/JobsView.vue')
```

### 8.3 权限控制

```javascript
// 路由守卫
beforeEnter: requireRole(['student'])
beforeEnter: requireRole(['teacher', 'admin'])
beforeEnter: requireRole(['admin'])
```

---

## 九、后端架构

### 9.1 项目结构

```
server/
├── src/
│   ├── index.js            # 入口文件
│   ├── db.js               # 数据库配置
│   ├── middleware/
│   │   ├── auth.js         # 认证中间件
│   │   └── error.js        # 错误处理
│   ├── routes/
│   │   ├── auth.js         # 认证路由
│   │   ├── users.js        # 用户管理
│   │   ├── resumes.js      # 简历管理
│   │   ├── jobs.js         # 岗位管理
│   │   ├── applications.js # 投递管理
│   │   ├── interviews.js   # 面试管理
│   │   ├── scores.js       # 成绩管理
│   │   ├── signin.js       # 签到管理
│   │   ├── ai-config.js    # AI配置
│   │   ├── system.js       # 系统配置
│   │   └── logs.js         # 操作日志
│   └── utils/
│       ├── ai.js           # AI调用封装
│       ├── parser.js       # PDF解析
│       ├── storage.js      # 对象存储
│       └── score.js        # 分数计算
├── scripts/
│   └── seed.js             # 数据初始化
└── tests/                  # 测试文件
```

### 9.2 中间件

**认证中间件 (authenticate)**：
- 验证 JWT Token
- 将用户信息附加到 req.user

**角色检查 (requireRole)**：
- 检查用户角色是否在允许列表中

**错误处理**：
- 统一错误格式返回
- 记录错误日志

### 9.3 存储方案

**MinIO 对象存储**：
- 简历文件上传到 MinIO
- 生成预签名 URL 供下载/预览
- 24小时有效期的临时链接

---

## 十、安全机制

### 10.1 认证安全

- JWT Token 身份验证
- Token 存储在 localStorage
- 首次登录强制修改密码

### 10.2 权限安全

- 前端路由守卫
- 后端接口权限校验
- 数据访问范围控制

### 10.3 数据安全

- 密码 bcrypt 加密存储
- SQL 注入防护（参数化查询）
- 文件上传类型限制（仅PDF）

---

## 十一、部署信息

### 11.1 生产环境

- **前端**：Sealos 容器部署
- **后端**：Sealos 容器部署
- **数据库**：PostgreSQL (Sealos)
- **对象存储**：MinIO

### 11.2 构建命令

```bash
# 前端构建
npm run build

# 后端启动
cd server && npm start
```

---

## 十二、关键业务规则

### 12.1 简历相关

1. 每名学生只能有一份有效简历
2. 重新上传会标记旧简历为 deleted
3. 重新上传会清空教师评价
4. AI评分基于简历文本内容
5. 教师可调整最终分数（0-100）

### 12.2 投递相关

1. 每名学生同一岗位只能投递一次
2. 投递后状态为"待审核"
3. 审核前可撤回
4. 审核通过后分配面试官
5. 只有通过审核的投递才能面试

### 12.3 面试相关

1. 面试官只能查看分配给自己的面试
2. 面试评分后自动计算最终成绩
3. 最终成绩 = 简历30% + 面试70%
4. 多次面试取最高分计算

### 12.4 签到相关

1. 管理员生成当日签到二维码
2. 学生扫码自动识别今日面试
3. 单日单面试：自动签到
4. 单日多面试：手动选择后签到
5. 签到状态实时同步到管理端

---

## 十三、系统特色功能

### 13.1 AI智能辅助

- 简历自动评分与评价
- 岗位匹配度分析
- 面试问题推荐
- 智能评语生成

### 13.2 完整的操作审计

- 21+ 种操作类型记录
- 支持筛选、导出
- 自动清理旧日志

### 13.3 灵活的评分机制

- AI初评 + 教师复评
- 支持撤销重新评价
- 修改历史可追溯

### 13.4 移动端适配

- 扫码签到（手机端）
- 响应式布局
- 二维码生成

---

*文档版本：2026-04-08*  
*系统版本：职面未来就业模拟系统*
