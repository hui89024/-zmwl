# 前端 UI 重新设计规范

> 基于 Uiverse.io Smit-Prajapati 的蓝白清新卡片风格，对整个"职面未来"系统进行视觉升级。

**Goal:** 将现有深色侧边栏后台风格升级为现代浅蓝白渐变卡片风格，保持登录页与内容区视觉一致，提升系统的专业感和亲和力。

**Architecture:** 建立统一的颜色变量和组件 CSS 规范（.card、.btn-primary、.input 等），逐步改造 Layout.vue 导航框架及各业务页面，确保风格一致且改动可回滚。

**Tech Stack:** Vue 3 + Scoped CSS（不引入新依赖），纯 CSS 变量/类实现。

---

## 一、颜色体系

| 名称 | 色值 | 用途 |
|------|------|------|
| `--primary-blue` | `rgb(16, 137, 211)` | 主标题、active 状态、主按钮起点 |
| `--primary-cyan` | `rgb(18, 177, 209)` | 渐变终点、焦点边框 |
| `--bg-page` | `#f4f7fb` | 页面背景、内容区背景 |
| `--bg-card` | `#ffffff` | 卡片背景、侧边栏背景 |
| `--bg-card-gradient` | `linear-gradient(0deg, rgb(255,255,255) 0%, rgb(244,247,251) 100%)` | 登录卡片背景 |
| `--text-primary` | `#1a1a2e` | 主要文字 |
| `--text-secondary` | `#666666` | 次要文字、描述 |
| `--text-muted` | `#64748b` | 表头、占位文字 |
| `--border` | `#e8eef4` | 边框、分隔线 |
| `--shadow-blue` | `rgba(133, 189, 215, 0.88)` | 卡片/按钮投影色 |
| `--shadow-soft` | `rgba(133, 189, 215, 0.2)` | 内容卡片轻投影 |
| `--success` | `#10b981` | 成功状态 |
| `--warning` | `#f59e0b` | 警告/待处理状态 |
| `--danger` | `#ef4444` | 危险/删除操作 |

---

## 二、全局组件规范

### 2.1 页面卡片 `.card`
```css
.card {
  background: #ffffff;
  border-radius: 20px;
  padding: 1.5rem;
  box-shadow: rgba(133, 189, 215, 0.2) 0px 10px 20px -5px;
}
```
- 所有信息块、表格容器、表单区统一使用 `.card`。

### 2.2 主按钮 `.btn-primary`
```css
.btn-primary {
  display: inline-block;
  font-weight: bold;
  background: linear-gradient(45deg, rgb(16, 137, 211) 0%, rgb(18, 177, 209) 100%);
  color: white;
  padding: 10px 24px;
  border-radius: 16px;
  border: none;
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 12px 10px -10px;
  transition: all 0.2s ease-in-out;
  cursor: pointer;
}
.btn-primary:hover {
  transform: translateY(-1px) scale(1.02);
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 16px 12px -10px;
}
```

### 2.3 次按钮 `.btn-secondary`
```css
.btn-secondary {
  display: inline-block;
  font-weight: 600;
  background: #ffffff;
  color: rgb(16, 137, 211);
  padding: 9px 22px;
  border-radius: 16px;
  border: 1px solid rgb(16, 137, 211);
  transition: all 0.2s ease-in-out;
  cursor: pointer;
}
.btn-secondary:hover {
  background: #f0f9ff;
}
```

### 2.4 危险按钮 `.btn-danger`
```css
.btn-danger {
  display: inline-block;
  font-weight: 600;
  background: #ef4444;
  color: white;
  padding: 9px 22px;
  border-radius: 16px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease-in-out;
}
.btn-danger:hover {
  background: #dc2626;
}
```

### 2.5 输入框 `.input`
```css
.input {
  width: 100%;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  padding: 10px 16px;
  border-radius: 12px;
  transition: all 0.2s ease;
}
.input:focus {
  outline: none;
  border-color: rgb(16, 137, 211);
  box-shadow: 0 0 0 3px rgba(16, 137, 211, 0.1);
}
```
- 登录页输入框特化版本：无边框、圆角 `20px`、内投影 `#cff0ff 0px 10px 10px -5px`、focus 两侧边框。

### 2.6 状态标签 `.badge`
```css
.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.badge-success { background: #d1fae5; color: #047857; }
.badge-warning { background: #fef3c7; color: #b45309; }
.badge-danger  { background: #fee2e2; color: #b91c1c; }
.badge-info    { background: #e0f2fe; color: #0369a1; }
```

### 2.7 表格 `.data-table`
```css
.data-table {
  width: 100%;
  border-collapse: collapse;
}
.data-table thead {
  background: #f8fafc;
}
.data-table th {
  padding: 12px 16px;
  text-align: left;
  font-size: 0.875rem;
  font-weight: 600;
  color: #64748b;
}
.data-table td {
  padding: 14px 16px;
  border-top: 1px solid #f1f5f9;
  color: #334155;
}
.data-table tbody tr:hover {
  background: #f0f9ff;
}
```

---

## 三、页面级设计规范

### 3.1 登录页 (`src/views/LoginView.vue`)
- 页面背景：`#f4f7fb`
- 居中卡片：完全复用 Uiverse 参考风格
  - `max-width: 380px`
  - 圆角 `40px`
  - 背景 `linear-gradient(0deg, #fff 0%, #f4f7fb 100%)`
  - `border: 5px solid #fff`
  - 投影 `rgba(133,189,215,0.88) 0px 30px 30px -20px`
- 标题：`"职面未来 — 就业模拟系统"`，颜色 `rgb(16,137,211)`，`font-weight: 900`
- 输入框：圆角 `20px`、无 border、纯白底、`#cff0ff` 内投影、focus 两侧 `2px solid #12B1D1`
- 登录按钮：蓝青渐变、圆角 `20px`、全宽、大号 padding `15px`、hover 微缩放
- 去掉社交登录和协议区块（系统不需要）

### 3.2 侧边栏布局 (`src/components/Layout.vue`)
- 整体：`display: flex; height: 100vh;`
- 侧边栏：
  - 宽度 `240px`
  - 背景 `#ffffff`
  - 右边框 `1px solid #e8eef4`
  - Logo 区：`padding: 1.5rem`，标题 `1.5rem`、`font-weight: 800`、主色蓝
  - 导航链接：每个链接 `padding: 0.75rem 1rem`、`margin: 4px 12px`、圆角 `12px`
    - 默认：`color: #4a5568`
    - hover：`background: #f0f9ff; color: rgb(16,137,211)`
    - active：`background: #f0f9ff; color: rgb(16,137,211); font-weight: 600; position: relative;`
      - 左侧加 `4px` 主色蓝竖条：`::before { content: ''; position: absolute; left: 0; top: 8px; bottom: 8px; width: 4px; background: rgb(16,137,211); border-radius: 0 4px 4px 0; }`
  - 底部用户区：`margin-top: auto; border-top: 1px solid #e8eef4; padding: 1rem 1.5rem`
    - 用户名字 `color: #1a1a2e; font-weight: 600`
    - 退出按钮：小号 Primary 按钮样式
- 内容区：
  - 背景 `#f4f7fb`
  - `padding: 2rem`
  - 页面标题：`font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem`

### 3.3 岗位广场 (`src/views/student/JobsView.vue`)
- 整个页面标题下方套一个 `.card` 作为筛选条容器，或筛选条直接放在标题行用 inline 布局
- 输入框使用 `.input`
- 筛选按钮 `.btn-primary`
- 每个岗位卡片：`.card`，包含：
  - 标题 `job.title`：`font-size: 1.25rem; font-weight: 700; color: #1a1a2e`
  - 公司名 `job.company`：`.btn-secondary` 风格徽章或普通文字 `color: #64748b`
  - 元信息一行：`color: #666`
  - 投递按钮 `.btn-primary`

### 3.4 简历管理 (`src/views/student/ResumeView.vue`)
- 上传区套 `.card`
- 上传按钮 `.btn-primary`
- 简历信息（文件名、AI 评分）用 `.card` 展示
- AI 分数数字放大显示，`font-size: 2rem; font-weight: 800; color: rgb(16,137,211)`

### 3.5 我的投递 (`src/views/student/ApplicationsView.vue`)
- 表格外层套 `.card`
- 状态列改为 `.badge` 标签：`pending` badge-warning、`approved` badge-success、`rejected` badge-danger
- 操作按钮根据场景使用 `.btn-primary` 或 `.btn-danger`

### 3.6 成绩查询（学生）(`src/views/student/ScoreView.vue`)
- 综合成绩用大号数字卡片展示在顶部
- AI 评语单独 `.card`
- 各项得分用网格小卡片排列

### 3.7 投递复核 (`src/views/teacher/ReviewView.vue`)
- 表格 `.card` 容器
- 操作列紧凑按钮组（通过 `.btn-secondary` / `.btn-danger`）

### 3.8 面试评分 (`src/views/teacher/InterviewView.vue`)
- 学生信息和岗位信息卡片化
- 四个维度评分输入框使用 `.input`，圆角 `12px`
- 提交按钮 `.btn-primary` 全宽或居右

### 3.9 成绩总览/成绩查看 (`src/views/teacher/ScoresView.vue` / `src/views/admin/ScoresView.vue`)
- 表格 `.card` 容器
- 表头浅灰 `background: #f8fafc`
- AI 评语 `pre` 保持换行但加滚动条或 `max-width`

### 3.10 用户管理 (`src/views/admin/UsersView.vue`)
- 新增/编辑表单 `.card`
- 用户列表表格 `.card`
- 按钮组 Primary + Danger

### 3.11 岗位管理 (`src/views/admin/JobsView.vue`)
- 岗位表单 `.card`
- 岗位列表表格 `.card`
- 状态开关可用 toggle 样式（或保持 checkbox）

---

## 四、动画与交互规范

- 所有按钮 hover：`transform: translateY(-1px)` 或 `scale(1.02)`，过渡 `0.2s ease`
- 卡片 hover：投影加深 `0.3s ease`
- 链接 hover：背景色或文字色变化 `0.2s`
- 输入框 focus：边框色变主色蓝 + 外发光环 `0.2s`
- 页面切换：不引入复杂动画，保持简洁

---

## 五、文件改动清单

| 文件 | 操作 | 改动说明 |
|------|------|----------|
| `src/views/LoginView.vue` | 重写样式 | 全面替换为 Uiverse 清新卡片风格 |
| `src/components/Layout.vue` | 重写样式 | 侧边栏浅色现代风格，导航链接 active 指示器 |
| `src/assets/main.css` | 修改 | 覆盖全局重置样式，移除 #app 的 `grid-template-columns: 1fr 1fr` |
| `src/views/student/JobsView.vue` | 重写样式 | 筛选条、岗位卡片卡片化 |
| `src/views/student/ResumeView.vue` | 重写样式 | 上传区、信息卡片化 |
| `src/views/student/ApplicationsView.vue` | 重写样式 | 表格套卡片，状态 badge 化 |
| `src/views/student/ScoreView.vue` | 重写样式 | 得分卡片化展示 |
| `src/views/teacher/ReviewView.vue` | 重写样式 | 表格卡片化，按钮规范化 |
| `src/views/teacher/InterviewView.vue` | 重写样式 | 评分区卡片化，输入框统一 |
| `src/views/teacher/ScoresView.vue` | 重写样式 | 表格卡片化 |
| `src/views/admin/UsersView.vue` | 重写样式 | 表单和表格卡片化 |
| `src/views/admin/JobsView.vue` | 重写样式 | 表单和表格卡片化 |
| `src/views/admin/ScoresView.vue` | 重写样式 | 表格卡片化 |

---

## 六、测试计划

1. 登录页视觉检查：卡片投影、输入框 focus 效果、按钮 hover 动画正常。
2. 登录进入后侧边栏检查：各角色导航正确、active 状态指示器跟随当前页面。
3. 各页面表格/卡片检查：无样式断裂、表格 overflow 处理正常（横向滚动条）。
4. 移动端基础检查：Layout 在窄屏下可正常使用（至少内容区可滚动，表格不严重变形）。

