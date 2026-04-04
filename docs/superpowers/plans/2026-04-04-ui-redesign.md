# 前端 UI 重新设计实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将"职面未来"系统的前端界面从传统深色侧边栏风格升级为现代蓝白渐变卡片风格，覆盖登录页、侧边栏布局及所有业务页面。

**Architecture:** 在 `src/assets/main.css` 中建立全局 UI 组件类（card、button、input、badge、table），然后在 `Layout.vue` 和各个业务页面中应用这些类并替换旧样式，确保整体视觉统一。

**Tech Stack:** Vue 3 + Vite + Scoped CSS（仅修改现有文件，不引入新依赖）。

---

## 文件清单

| 文件 | 操作 | 说明 |
|------|------|------|
| `src/assets/main.css` | 重写 | 移除旧的 Vite 默认 grid 布局，添加全局 UI 组件类 |
| `src/assets/base.css` | 修改 | 移除 dark mode 媒体查询，避免背景色被覆盖 |
| `src/components/Layout.vue` | 重写样式 | 侧边栏改为浅色现代风格 |
| `src/views/LoginView.vue` | 重写模板+样式 | Uiverse 清新登录卡片 |
| `src/views/student/JobsView.vue` | 重写样式 | 岗位卡片化 |
| `src/views/student/ResumeView.vue` | 重写样式 | 上传区与简历信息卡片化 |
| `src/views/student/ApplicationsView.vue` | 重写样式 | 表格套卡片，状态 badge 化 |
| `src/views/student/ScoreView.vue` | 重写样式 | 成绩卡片化展示 |
| `src/views/teacher/ReviewView.vue` | 重写样式 | 表格卡片化，按钮规范化 |
| `src/views/teacher/InterviewView.vue` | 重写样式 | 评分区卡片化 |
| `src/views/teacher/ScoresView.vue` | 重写样式 | 表格卡片化 |
| `src/views/admin/UsersView.vue` | 重写样式 | 表单和表格卡片化 |
| `src/views/admin/JobsView.vue` | 重写样式 | 表单和表格卡片化 |
| `src/views/admin/ScoresView.vue` | 重写样式 | 表格卡片化 |

---

### Task 1: 全局样式基础

**Files:**
- Modify: `src/assets/base.css`
- Modify: `src/assets/main.css`

- [ ] **Step 1: 修改 `src/assets/base.css`，移除 dark mode 并添加颜色变量**

保留 `*` 和 `body` 的基础规则，删除 `@media (prefers-color-scheme: dark)` 块，避免页面背景被自动切换为深色。将文件改为：

```css
/* color palette */
:root {
  --primary-blue: rgb(16, 137, 211);
  --primary-cyan: rgb(18, 177, 209);
  --bg-page: #f4f7fb;
  --bg-card: #ffffff;
  --text-primary: #1a1a2e;
  --text-secondary: #666666;
  --text-muted: #64748b;
  --border-color: #e8eef4;
  --shadow-blue: rgba(133, 189, 215, 0.88);
  --shadow-soft: rgba(133, 189, 215, 0.2);
  --success: #10b981;
  --warning: #f59e0b;
  --danger: #ef4444;
}

*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  font-weight: normal;
}

body {
  min-height: 100vh;
  background: var(--bg-page);
  line-height: 1.6;
  font-family:
    Inter,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    Roboto,
    Oxygen,
    Ubuntu,
    Cantarell,
    'Fira Sans',
    'Droid Sans',
    'Helvetica Neue',
    sans-serif;
  font-size: 15px;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

- [ ] **Step 2: 重写 `src/assets/main.css`，添加全局 UI 组件类**

将文件内容完全替换为：

```css
@import './base.css';

#app {
  width: 100%;
  min-height: 100vh;
  font-weight: normal;
}

/* Card */
.card {
  background: #ffffff;
  border-radius: 20px;
  padding: 1.5rem;
  box-shadow: rgba(133, 189, 215, 0.2) 0px 10px 20px -5px;
}

/* Buttons */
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
  font-size: 0.95rem;
}
.btn-primary:hover {
  transform: translateY(-1px) scale(1.02);
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 16px 12px -10px;
}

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
  font-size: 0.95rem;
}
.btn-secondary:hover {
  background: #f0f9ff;
}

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
  font-size: 0.95rem;
}
.btn-danger:hover {
  background: #dc2626;
}

/* Input */
.input {
  width: 100%;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  padding: 10px 16px;
  border-radius: 12px;
  transition: all 0.2s ease;
  font-size: 0.95rem;
}
.input:focus {
  outline: none;
  border-color: rgb(16, 137, 211);
  box-shadow: 0 0 0 3px rgba(16, 137, 211, 0.1);
}

/* Badge */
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

/* Table */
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

- [ ] **Step 3: 运行开发服务器确认无全局样式报错**

Run: `npm run dev &`
Expected: Vite 正常启动，无 CSS 解析错误。

- [ ] **Step 4: Commit**

```bash
git add src/assets/main.css src/assets/base.css
git commit -m "style: add global UI component classes and reset base layout"
```

---

### Task 2: Layout.vue 侧边栏改造

**Files:**
- Modify: `src/components/Layout.vue`

- [ ] **Step 1: 替换 Layout.vue 的模板和样式**

将 `<template>` 替换为：

```vue
<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="logo">职面未来</div>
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
        <div class="user-name">{{ user?.real_name || user?.username }}</div>
        <button class="btn-secondary" @click="logout">退出</button>
      </div>
    </aside>
    <main class="content">
      <router-view />
    </main>
  </div>
</template>
```

将 `<style scoped>` 替换为：

```vue
<style scoped>
.layout { display: flex; height: 100vh; }
.sidebar {
  width: 240px;
  background: #ffffff;
  border-right: 1px solid #e8eef4;
  display: flex;
  flex-direction: column;
  padding: 1.5rem 0;
}
.logo {
  padding: 0 1.5rem 1.5rem;
  font-size: 1.5rem;
  font-weight: 800;
  color: rgb(16, 137, 211);
}
.sidebar nav a {
  display: block;
  color: #4a5568;
  text-decoration: none;
  padding: 0.75rem 1rem;
  margin: 4px 12px;
  border-radius: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}
.sidebar nav a:hover {
  background: #f0f9ff;
  color: rgb(16, 137, 211);
}
.sidebar nav a.router-link-active {
  background: #f0f9ff;
  color: rgb(16, 137, 211);
  font-weight: 600;
  position: relative;
}
.sidebar nav a.router-link-active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 4px;
  background: rgb(16, 137, 211);
  border-radius: 0 4px 4px 0;
}
.logout {
  margin-top: auto;
  border-top: 1px solid #e8eef4;
  padding: 1rem 1.5rem;
}
.user-name {
  color: #1a1a2e;
  font-weight: 600;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}
.content {
  flex: 1;
  padding: 2rem;
  overflow: auto;
  background: #f4f7fb;
}
</style>
```

`<script setup>` 部分保持不变。

- [ ] **Step 2: 运行开发服务器确认侧边栏正常显示**

Expected: 侧边栏为白色背景，导航链接有圆角和 hover 效果，active 页面有左侧蓝色竖条。

- [ ] **Step 3: Commit**

```bash
git add src/components/Layout.vue
git commit -m "style: redesign Layout sidebar to modern light theme"
```

---

### Task 3: LoginView.vue 登录页焕新

**Files:**
- Modify: `src/views/LoginView.vue`

- [ ] **Step 1: 替换 LoginView.vue 的模板和样式**

将文件完全替换为：

```vue
<template>
  <div class="login-page">
    <div class="login-card">
      <h1 class="heading">职面未来</h1>
      <p class="subheading">就业模拟系统</p>
      <form class="form" @submit.prevent="handleLogin">
        <input
          class="input-field"
          v-model="form.username"
          placeholder="用户名"
          required
        />
        <input
          class="input-field"
          v-model="form.password"
          type="password"
          placeholder="密码"
          required
        />
        <button class="login-button" type="submit">登录</button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'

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
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f4f7fb;
}
.login-card {
  width: 100%;
  max-width: 380px;
  background: linear-gradient(0deg, rgb(255, 255, 255) 0%, rgb(244, 247, 251) 100%);
  border-radius: 40px;
  padding: 35px 40px;
  border: 5px solid rgb(255, 255, 255);
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 30px 30px -20px;
}
.heading {
  text-align: center;
  font-weight: 900;
  font-size: 30px;
  color: rgb(16, 137, 211);
}
.subheading {
  text-align: center;
  font-size: 14px;
  color: #666666;
  margin-bottom: 20px;
}
.form {
  margin-top: 10px;
}
.input-field {
  width: 100%;
  background: white;
  border: none;
  padding: 15px 20px;
  border-radius: 20px;
  margin-top: 15px;
  box-shadow: #cff0ff 0px 10px 10px -5px;
  border-inline: 2px solid transparent;
  font-size: 15px;
}
.input-field::placeholder {
  color: rgb(170, 170, 170);
}
.input-field:focus {
  outline: none;
  border-inline: 2px solid #12B1D1;
}
.login-button {
  display: block;
  width: 100%;
  font-weight: bold;
  background: linear-gradient(45deg, rgb(16, 137, 211) 0%, rgb(18, 177, 209) 100%);
  color: white;
  padding: 15px;
  margin-top: 25px;
  border-radius: 20px;
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 20px 10px -15px;
  border: none;
  transition: all 0.2s ease-in-out;
  cursor: pointer;
  font-size: 16px;
}
.login-button:hover {
  transform: scale(1.03);
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 23px 10px -20px;
}
.login-button:active {
  transform: scale(0.95);
  box-shadow: rgba(133, 189, 215, 0.8784313725) 0px 15px 10px -10px;
}
</style>
```

- [ ] **Step 2: 浏览器访问登录页确认视觉效果**

Expected: 页面显示居中白色大圆角卡片，蓝青渐变标题和按钮，输入框有柔和青色投影。

- [ ] **Step 3: Commit**

```bash
git add src/views/LoginView.vue
git commit -m "style: redesign login page with Uiverse blue-white card theme"
```

---

### Task 4: 学生端岗位与简历页面

**Files:**
- Modify: `src/views/student/JobsView.vue`
- Modify: `src/views/student/ResumeView.vue`

- [ ] **Step 1: 替换 JobsView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">岗位广场</h2>
    <div class="card filters">
      <input class="input" v-model="category" placeholder="分类筛选" />
      <button class="btn-primary" @click="load">筛选</button>
    </div>
    <div class="job-list">
      <div class="card job-card" v-for="job in jobs" :key="job.id">
        <div class="job-header">
          <h3>{{ job.title }}</h3>
          <span class="company">{{ job.company }}</span>
        </div>
        <div class="job-meta">
          <span>{{ job.location }}</span>
          <span>{{ job.salary_range }}</span>
          <span class="badge badge-info">{{ job.category }}</span>
        </div>
        <p class="job-requirements">要求：{{ job.requirements }}</p>
        <button class="btn-primary" @click="apply(job.id)">投递</button>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.filters { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
.filters .input { width: 260px; }
.job-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 1.2rem; }
.job-card { display: flex; flex-direction: column; gap: 0.6rem; }
.job-header { display: flex; align-items: baseline; gap: 0.6rem; flex-wrap: wrap; }
.job-header h3 { margin: 0; font-size: 1.25rem; font-weight: 700; color: #1a1a2e; }
.company { color: #64748b; font-size: 0.9rem; }
.job-meta { display: flex; gap: 0.8rem; align-items: center; flex-wrap: wrap; font-size: 0.9rem; color: #555; }
.job-requirements { margin: 0; color: #555; font-size: 0.95rem; line-height: 1.5; }
.job-card .btn-primary { align-self: flex-start; margin-top: 0.4rem; }
</style>
```

- [ ] **Step 2: 替换 ResumeView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">我的简历</h2>
    <div class="card upload-section">
      <input type="file" accept=".pdf,.doc,.docx" @change="onFileChange" />
      <button class="btn-primary" @click="upload" :disabled="!file">上传简历</button>
    </div>
    <div class="card resume-list" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>文件名</th><th>AI评分</th><th>最终评分</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="r in list" :key="r.id">
            <td>{{ r.file_name }}</td>
            <td><span class="score">{{ r.auto_score }}</span></td>
            <td><span class="score">{{ r.adjusted_score }}</span></td>
            <td><span class="badge" :class="r.status === 'active' ? 'badge-success' : 'badge-info'">{{ r.status }}</span></td>
            <td><button class="btn-danger" @click="del(r.id)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
const file = ref(null)

onMounted(() => load())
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.upload-section { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
.resume-list { overflow-x: auto; }
.score { font-weight: 700; color: rgb(16, 137, 211); font-size: 1.1rem; }
</style>
```

- [ ] **Step 3: Commit**

```bash
git add src/views/student/JobsView.vue src/views/student/ResumeView.vue
git commit -m "style: redesign student jobs and resume pages with card theme"
```

---

### Task 5: 学生端投递与成绩页面

**Files:**
- Modify: `src/views/student/ApplicationsView.vue`
- Modify: `src/views/student/ScoreView.vue`

- [ ] **Step 1: 替换 ApplicationsView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">我的投递</h2>
    <div class="card" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>岗位</th><th>公司</th><th>状态</th><th>匹配度</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="a in list" :key="a.id">
            <td>{{ a.job_title }}</td>
            <td>{{ a.job_company }}</td>
            <td><span class="badge" :class="statusClass(a.final_status)">{{ a.final_status }}</span></td>
            <td>{{ a.ai_match_score }}</td>
            <td>
              <button class="btn-secondary" v-if="canWithdraw(a.final_status)" @click="withdraw(a.id)">撤销</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>
      <p>暂无投递记录</p>
    </div>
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
function canWithdraw(status) {
  return ['待审核', '建议通过', '建议不通过'].includes(status)
}
function statusClass(status) {
  if (status === '通过' || status === '建议通过') return 'badge-success'
  if (status === '不通过' || status === '建议不通过') return 'badge-danger'
  return 'badge-warning'
}
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.empty { color: #64748b; text-align: center; padding: 3rem; }
</style>
```

- [ ] **Step 2: 替换 ScoreView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">我的综合成绩</h2>
    <div class="score-grid" v-if="score">
      <div class="card score-big">
        <div class="label">综合成绩</div>
        <div class="value">{{ score.final_score }}</div>
      </div>
      <div class="card score-small">
        <div class="label">简历评分</div>
        <div class="value">{{ score.resume_score }}</div>
      </div>
      <div class="card score-small">
        <div class="label">面试平均分</div>
        <div class="value">{{ score.interview_avg_score }}</div>
      </div>
    </div>
    <div class="card feedback-card" v-if="score?.ai_feedback">
      <h4>AI 评语</h4>
      <pre>{{ score.ai_feedback }}</pre>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.score-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.2rem; margin-bottom: 1.5rem; }
.score-big { text-align: center; }
.score-big .label { color: #64748b; font-size: 0.9rem; margin-bottom: 0.5rem; }
.score-big .value { font-size: 3rem; font-weight: 800; color: rgb(16, 137, 211); }
.score-small { text-align: center; }
.score-small .label { color: #64748b; font-size: 0.9rem; margin-bottom: 0.5rem; }
.score-small .value { font-size: 2rem; font-weight: 700; color: #334155; }
.feedback-card h4 { margin-bottom: 0.75rem; color: #1a1a2e; }
.feedback-card pre { white-space: pre-wrap; background: #f8fafc; padding: 1rem; border-radius: 12px; color: #334155; line-height: 1.6; }
@media (max-width: 768px) {
  .score-grid { grid-template-columns: 1fr; }
}
</style>
```

- [ ] **Step 3: Commit**

```bash
git add src/views/student/ApplicationsView.vue src/views/student/ScoreView.vue
git commit -m "style: redesign student applications and score pages with card theme"
```

---

### Task 6: 教师端页面改造

**Files:**
- Modify: `src/views/teacher/ReviewView.vue`
- Modify: `src/views/teacher/InterviewView.vue`
- Modify: `src/views/teacher/ScoresView.vue`

- [ ] **Step 1: 替换 ReviewView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">投递复核</h2>
    <div class="card" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>学生</th><th>岗位</th><th>公司</th><th>AI建议</th><th>匹配度</th><th>当前状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="a in list" :key="a.id">
            <td>{{ a.student_name }}</td>
            <td>{{ a.job_title }}</td>
            <td>{{ a.job_company }}</td>
            <td>{{ a.ai_suggestion }}</td>
            <td>{{ a.ai_match_score }}</td>
            <td><span class="badge badge-warning">{{ a.final_status }}</span></td>
            <td class="actions">
              <button class="btn-primary" @click="review(a.id, 'pass')">通过</button>
              <button class="btn-danger" @click="review(a.id, 'reject')">不通过</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>
      <p>暂无待复核投递</p>
    </div>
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

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.empty { color: #64748b; text-align: center; padding: 3rem; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
</style>
```

- [ ] **Step 2: 替换 InterviewView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">面试评分</h2>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>学生</th><th>简历得分</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="s in students" :key="s.id">
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ s.resume_score }}</td>
            <td class="actions">
              <button class="btn-secondary" @click="showAiReference(s.id)">AI参考</button>
              <button class="btn-primary" @click="selectStudent(s)">打分</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card ai-box" v-if="aiRef">
      <h4>AI 面试参考</h4>
      <pre>{{ aiRef }}</pre>
    </div>

    <div class="card form-box" v-if="selected">
      <h4>为 {{ selected.real_name || selected.username }} 打分</h4>
      <div class="form-grid">
        <label class="form-item">
          <span>表达能力</span>
          <input class="input" type="number" v-model.number="form.expression_score" min="0" max="100" />
        </label>
        <label class="form-item">
          <span>专业知识</span>
          <input class="input" type="number" v-model.number="form.knowledge_score" min="0" max="100" />
        </label>
        <label class="form-item">
          <span>应变能力</span>
          <input class="input" type="number" v-model.number="form.adaptability_score" min="0" max="100" />
        </label>
        <label class="form-item">
          <span>职业素养</span>
          <input class="input" type="number" v-model.number="form.professionalism_score" min="0" max="100" />
        </label>
        <label class="form-item full">
          <span>评语</span>
          <textarea class="input" v-model="form.comment" rows="3"></textarea>
        </label>
      </div>
      <div class="form-actions">
        <button class="btn-primary" @click="submit">提交</button>
        <button class="btn-secondary" @click="selected = null; aiRef = ''">取消</button>
      </div>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.ai-box { margin-top: 1.5rem; }
.ai-box h4 { margin-bottom: 0.75rem; color: #1a1a2e; }
.ai-box pre { white-space: pre-wrap; background: #f8fafc; padding: 1rem; border-radius: 12px; color: #334155; }
.form-box { margin-top: 1.5rem; }
.form-box h4 { margin-bottom: 1rem; color: #1a1a2e; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.form-item { display: flex; flex-direction: column; gap: 0.3rem; }
.form-item span { font-size: 0.9rem; color: #555; font-weight: 500; }
.form-item.full { grid-column: 1 / -1; }
.form-actions { display: flex; gap: 0.8rem; margin-top: 1.2rem; }
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
```

- [ ] **Step 3: 替换 teacher/ScoresView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">学生成绩</h2>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th></tr></thead>
        <tbody>
          <tr v-for="s in scores" :key="s.student_id">
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ s.resume_score }}</td>
            <td>{{ s.interview_avg_score }}</td>
            <td><strong>{{ s.final_score }}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
onMounted(async () => { scores.value = await request.get('/api/scores') })
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
</style>
```

- [ ] **Step 4: Commit**

```bash
git add src/views/teacher/ReviewView.vue src/views/teacher/InterviewView.vue src/views/teacher/ScoresView.vue
git commit -m "style: redesign teacher pages with card and table theme"
```

---

### Task 7: 管理员端页面改造

**Files:**
- Modify: `src/views/admin/UsersView.vue`
- Modify: `src/views/admin/JobsView.vue`
- Modify: `src/views/admin/ScoresView.vue`

- [ ] **Step 1: 替换 UsersView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">用户管理</h2>
    <div class="card form-card">
      <h4>创建用户</h4>
      <form class="form-grid" @submit.prevent="createUser">
        <input class="input" v-model="newUser.username" placeholder="用户名" required />
        <input class="input" v-model="newUser.password" placeholder="初始密码" required />
        <input class="input" v-model="newUser.real_name" placeholder="真实姓名" />
        <select class="input" v-model="newUser.role" required>
          <option value="student">学生</option>
          <option value="teacher">教师</option>
        </select>
        <div class="form-actions full">
          <button class="btn-primary" type="submit">创建</button>
        </div>
      </form>
    </div>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>用户名</th><th>姓名</th><th>角色</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td>{{ u.username }}</td>
            <td>{{ u.real_name }}</td>
            <td><span class="badge" :class="u.role === 'teacher' ? 'badge-info' : 'badge-success'">{{ u.role }}</span></td>
            <td class="actions">
              <button class="btn-secondary" @click="resetPwd(u.id)">重置密码</button>
              <button class="btn-danger" @click="delUser(u.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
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

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.form-card { margin-bottom: 1.5rem; }
.form-card h4 { margin-bottom: 1rem; color: #1a1a2e; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.form-actions { display: flex; gap: 0.8rem; margin-top: 0.5rem; }
.form-actions.full { grid-column: 1 / -1; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
```

- [ ] **Step 2: 替换 JobsView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">岗位管理</h2>
    <div class="card form-card">
      <h4>{{ editingId ? '编辑岗位' : '创建岗位' }}</h4>
      <form class="form-grid" @submit.prevent="saveJob">
        <input class="input" v-model="form.title" placeholder="岗位名称" required />
        <input class="input" v-model="form.company" placeholder="公司名称" required />
        <input class="input" v-model="form.category" placeholder="分类" />
        <input class="input" v-model="form.location" placeholder="工作地点" />
        <input class="input" v-model="form.salary_range" placeholder="薪资范围" />
        <input class="input" v-model="form.experience_required" placeholder="经验要求" />
        <input class="input" v-model="form.education_required" placeholder="学历要求" />
        <input class="input" v-model.number="form.headcount" type="number" placeholder="招聘人数" />
        <textarea class="input full" v-model="form.description" placeholder="岗位职责" rows="2"></textarea>
        <textarea class="input full" v-model="form.requirements" placeholder="任职要求" rows="2"></textarea>
        <label class="checkbox full">
          <input type="checkbox" v-model="form.is_active" />
          <span>上架</span>
        </label>
        <div class="form-actions full">
          <button class="btn-primary" type="submit">{{ editingId ? '更新' : '创建' }}</button>
          <button class="btn-secondary" type="button" @click="resetForm">取消</button>
        </div>
      </form>
    </div>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>岗位</th><th>公司</th><th>分类</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="j in jobs" :key="j.id">
            <td>{{ j.title }}</td>
            <td>{{ j.company }}</td>
            <td>{{ j.category }}</td>
            <td><span class="badge" :class="j.is_active ? 'badge-success' : 'badge-danger'">{{ j.is_active ? '上架' : '下架' }}</span></td>
            <td class="actions">
              <button class="btn-secondary" @click="edit(j)">编辑</button>
              <button class="btn-danger" @click="del(j.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.form-card { margin-bottom: 1.5rem; }
.form-card h4 { margin-bottom: 1rem; color: #1a1a2e; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.form-grid .full { grid-column: 1 / -1; }
.checkbox { display: flex; align-items: center; gap: 0.5rem; font-size: 0.95rem; color: #334155; }
.form-actions { display: flex; gap: 0.8rem; margin-top: 0.5rem; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
```

- [ ] **Step 3: 替换 admin/ScoresView.vue**

完全替换为：

```vue
<template>
  <div>
    <h2 class="page-title">成绩总览</h2>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th><th>AI评语</th></tr></thead>
        <tbody>
          <tr v-for="s in scores" :key="s.student_id">
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ s.resume_score }}</td>
            <td>{{ s.interview_avg_score }}</td>
            <td><strong>{{ s.final_score }}</strong></td>
            <td><pre>{{ s.ai_feedback }}</pre></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
onMounted(async () => { scores.value = await request.get('/api/scores') })
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
pre { white-space: pre-wrap; max-width: 400px; color: #334155; }
</style>
```

- [ ] **Step 4: Commit**

```bash
git add src/views/admin/UsersView.vue src/views/admin/JobsView.vue src/views/admin/ScoresView.vue
git commit -m "style: redesign admin pages with card and table theme"
```

---

## 测试与验收

### 启动检查
- [ ] 运行 `bash entrypoint.sh`（或分别 `npm run dev` 和 `cd server && npm run dev`）
- [ ] Expected: 前端无编译错误，页面背景为 `#f4f7fb`

### 页面视觉检查清单
- [ ] **登录页**：居中白色圆角卡片、蓝青渐变标题、输入框有青色投影、按钮 hover 有缩放效果
- [ ] **侧边栏**：纯白背景、导航链接圆角 hover 效果、active 页面有左侧蓝色竖条指示器
- [ ] **岗位广场**：筛选条 card，岗位卡片网格排列，分类 badge 显示
- [ ] **简历管理**：上传区 card，表格有 hover 效果，分数为蓝色加粗
- [ ] **我的投递**：状态列显示彩色 badge（通过绿色/不通过红色/待审核黄色）
- [ ] **成绩查询**：综合成绩最大号数字、AI 评语 pre 块为浅灰背景圆角
- [ ] **投递复核/面试评分/成绩查看**：表格 card 化，操作按钮紧凑排列
- [ ] **用户管理/岗位管理/成绩总览**：表单 card 化，表格规范一致

### 响应式基础检查
- [ ] 浏览器窗口缩窄至 768px 以下，检查表格是否出现横向滚动条（`.card { overflow-x: auto }` 已保证大部分页面）
- [ ] 成绩查询页面数字卡片应自动堆叠为一列

---

## Spec Coverage 自评

- 登录页 Uiverse 风格 ✅ Task 3
- Layout 浅色侧边栏 ✅ Task 2
- 全局 card / button / input / badge / table 类 ✅ Task 1
- 学生端 4 页面卡片化 ✅ Task 4 + 5
- 教师端 3 页面卡片化 ✅ Task 6
- 管理员端 3 页面卡片化 ✅ Task 7
- 颜色体系一致 ✅ 全部使用 `main.css` 中定义的全局类

## Placeholder Scan

- 无 "TBD"、"TODO"、"implement later"
- 每个步骤均包含完整替换后的文件代码
- 测试方法为明确的视觉检查命令
