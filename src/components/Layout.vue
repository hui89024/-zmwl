<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="logo"><img src="/logo.png" alt="职面未来" /></div>
      <nav>
        <template v-if="role === 'student'">
          <router-link to="/student/resume">简历管理</router-link>
          <router-link to="/student/jobs">岗位广场</router-link>
          <router-link to="/student/applications">我的投递</router-link>
          <router-link to="/student/score">成绩查询</router-link>
        </template>
        <template v-else-if="role === 'teacher'">
          <router-link to="/teacher/review">投递复核</router-link>
          <router-link to="/teacher/interview">面试评分</router-link>
          <router-link to="/teacher/scores">成绩查看</router-link>
        </template>
        <template v-else-if="role === 'admin'">
          <router-link to="/admin/users">用户管理</router-link>
          <router-link to="/admin/jobs">岗位管理</router-link>
          <router-link to="/admin/scores">成绩总览</router-link>
          <router-link to="/admin/ai-config">AI模型配置</router-link>
          <router-link to="/admin/welcome-config">欢迎语配置</router-link>
        </template>
      </nav>

      <!-- 3D金字塔动画 -->
      <div class="pyramid-container">
        <div class="pyramid-loader">
          <div class="wrapper">
            <span class="side side1"></span>
            <span class="side side2"></span>
            <span class="side side3"></span>
            <span class="side side4"></span>
            <span class="shadow"></span>
          </div>
        </div>
      </div>

      <div class="logout">
        <div class="user-info">
          <span class="user-name">{{ user?.real_name || user?.username }}</span>
          <button class="btn-help" @click="showHelp = true" title="使用手册">📖 使用手册</button>
        </div>
        <button class="btn-secondary" @click="logout">退出</button>
      </div>
    </aside>
    <main class="content">
      <router-view />
    </main>
    <WelcomeModal
      :visible="showWelcome"
      :message="welcomeMessage"
      @close="closeWelcome"
    />

    <!-- 使用手册弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showHelp" class="help-modal-overlay" @click="showHelp = false">
          <div class="help-modal-container" @click.stop>
            <div class="help-modal-header">
              <h3>{{ helpTitle }} - 使用手册</h3>
              <button class="help-modal-close" @click="showHelp = false">&times;</button>
            </div>
            <div class="help-modal-body">
              <pre class="help-content">{{ currentHelpContent }}</pre>
            </div>
            <div class="help-modal-footer">
              <button class="btn-primary" @click="showHelp = false">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'
import WelcomeModal from './WelcomeModal.vue'

const role = ref(localStorage.getItem('role'))
const user = ref({})
const router = useRouter()

const showWelcome = ref(false)
const welcomeMessage = ref('欢迎来到职面未来——就业模拟系统')
const showHelp = ref(false)

// 使用手册内容
const helpContent = {
  student: `# 📚 学生端使用手册

## 一、系统简介
"职面未来"是一款就业模拟系统，帮助学生体验完整的求职流程。

## 二、功能模块

### 1. 简历管理
- 上传PDF格式简历
- 系统自动AI评分
- 支持重新上传

### 2. 岗位广场
- 浏览所有招聘岗位
- 按分类筛选岗位
- 投递简历（最多5个岗位）

### 3. 我的投递
- 查看投递状态
- 待审核状态可撤回
- 跟踪审核进度

### 4. 成绩查询
- 查看简历得分
- 查看面试成绩
- 查看AI综合评价

## 三、注意事项
- 首次登录需修改密码
- 每人最多投递5个岗位
- 岗位满员后无法投递`,

  teacher: `# 📚 教师端使用手册

## 一、系统简介
用于管理学生简历投递、进行面试评分和查看成绩。

## 二、功能模块

### 1. 投递复核
- 审核学生岗位投递
- 查看AI匹配建议
- 单条/批量通过或拒绝
- 导出数据为Excel

### 2. 面试评分
- 查看待面试学生
- 查看学生简历
- 四维度评分：
  - 表达能力（20分）
  - 专业知识（30分）
  - 应变能力（30分）
  - 职业素养（20分）
- 生成AI评语

### 3. 成绩查看
- 查看所有学生成绩
- 简历得分、面试成绩、最终得分
- 筛选和搜索功能

## 三、评分标准
- 优秀：90分以上
- 良好：80-89分
- 中等：70-79分
- 及格：60-69分
- 不及格：60分以下`,

  admin: `# 📚 管理员端使用手册

## 一、系统简介
用于系统整体管理，包括用户、岗位、成绩、配置等。

## 二、功能模块

### 1. 用户管理
- 添加/编辑/删除用户
- 分配角色（学生/教师/管理员）
- 重置用户密码

### 2. 岗位管理
- 发布招聘岗位
- 编辑岗位信息
- 启用/停用岗位

### 3. 成绩总览
- 查看所有学生成绩
- 导出成绩数据
- 数据分析

### 4. AI模型配置
- 配置AI服务商
- 设置API密钥
- 调整模型参数
- 测试连接

### 5. 欢迎语配置
- 设置登录欢迎语
- 个性化系统提示

## 三、注意事项
- 谨慎分配管理员权限
- 定期备份数据
- API密钥妥善保管`
}

const currentHelpContent = computed(() => {
  return helpContent[role.value] || helpContent.student
})

const helpTitle = computed(() => {
  const titles = { student: '学生端', teacher: '教师端', admin: '管理员端' }
  return titles[role.value] || '使用手册'
})

onMounted(async () => {
  try {
    user.value = await request.get('/api/auth/me')
    // 获取欢迎语配置
    const config = await request.get('/api/system/welcome-config')
    welcomeMessage.value = config.message

    // 检查是否是本次会话首次登录（通过localStorage标志）
    const hasShownWelcome = sessionStorage.getItem('welcome_shown')
    if (!hasShownWelcome) {
      showWelcome.value = true
      sessionStorage.setItem('welcome_shown', 'true')
    }
  } catch {}
})

function closeWelcome() {
  showWelcome.value = false
}

function logout() {
  localStorage.clear()
  sessionStorage.clear()
  router.push('/login')
}
</script>

<style scoped>
.layout { display: flex; height: 100vh; }
.sidebar {
  width: 240px;
  background: linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 30%, #cffafe 60%, #a5f3fc 100%);
  border-right: 1px solid rgba(34, 211, 238, 0.3);
  display: flex;
  flex-direction: column;
  padding: 1.5rem 0;
  position: relative;
  overflow: hidden;
}
.sidebar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background:
    radial-gradient(ellipse at 20% 30%, rgba(34, 211, 238, 0.2) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 70%, rgba(45, 212, 191, 0.12) 0%, transparent 50%),
    linear-gradient(90deg, rgba(34, 211, 238, 0.06) 1px, transparent 1px),
    linear-gradient(0deg, rgba(34, 211, 238, 0.06) 1px, transparent 1px);
  background-size: 100% 100%, 100% 100%, 20px 20px, 20px 20px;
  pointer-events: none;
}
.sidebar::after {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(
    45deg,
    transparent 40%,
    rgba(255, 255, 255, 0.03) 50%,
    transparent 60%
  );
  animation: tech-shine 8s ease-in-out infinite;
  pointer-events: none;
}
@keyframes tech-shine {
  0%, 100% { transform: translateX(-100%) rotate(45deg); }
  50% { transform: translateX(100%) rotate(45deg); }
}
.logo {
  padding: 0 1.5rem 1.5rem;
  position: relative;
  z-index: 1;
}
.logo img {
  width: 100%;
  max-width: 180px;
  height: auto;
  filter: drop-shadow(0 2px 4px rgba(0,0,0,0.15));
}
.sidebar nav {
  position: relative;
  z-index: 1;
}
.sidebar nav a {
  display: block;
  color: #0f172a;
  text-decoration: none;
  padding: 0.75rem 1rem;
  margin: 4px 12px;
  border-radius: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}
.sidebar nav a:hover {
  background: rgba(34, 211, 238, 0.2);
  color: #0891b2;
  box-shadow: 0 0 20px rgba(34, 211, 238, 0.35);
}
.sidebar nav a.router-link-active {
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.25) 0%, rgba(45, 212, 191, 0.25) 100%);
  color: #0e7490;
  font-weight: 600;
  position: relative;
  box-shadow: 0 0 20px rgba(34, 211, 238, 0.4), inset 0 1px 0 rgba(255,255,255,0.5);
}
.sidebar nav a.router-link-active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 4px;
  background: linear-gradient(180deg, #22d3ee 0%, #2dd4bf 100%);
  border-radius: 0 4px 4px 0;
  box-shadow: 0 0 10px rgba(34, 211, 238, 0.8);
}
.logout {
  margin-top: auto;
  border-top: 1px solid rgba(34, 211, 238, 0.25);
  padding: 1rem 1.5rem;
  position: relative;
  z-index: 1;
}

/* 3D金字塔动画 */
.pyramid-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 1rem 0;
  position: relative;
  z-index: 1;
}

.pyramid-loader {
  position: relative;
  width: 80px;
  height: 80px;
  display: block;
  transform-style: preserve-3d;
  transform: rotateX(-20deg);
}

.pyramid-loader .wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  animation: pyramid-spin 4s linear infinite;
}

@keyframes pyramid-spin {
  100% {
    transform: rotateY(360deg);
  }
}

.pyramid-loader .wrapper .side {
  width: 35px;
  height: 35px;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  margin: auto;
  transform-origin: center top;
  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
}

.pyramid-loader .wrapper .side1 {
  transform: rotateZ(-30deg) rotateY(90deg);
  background: conic-gradient(#2BDEAC, #F028FD, #D8CCE6, #2F2585);
}

.pyramid-loader .wrapper .side2 {
  transform: rotateZ(30deg) rotateY(90deg);
  background: conic-gradient(#2F2585, #D8CCE6, #F028FD, #2BDEAC);
}

.pyramid-loader .wrapper .side3 {
  transform: rotateX(30deg);
  background: conic-gradient(#2F2585, #D8CCE6, #F028FD, #2BDEAC);
}

.pyramid-loader .wrapper .side4 {
  transform: rotateX(-30deg);
  background: conic-gradient(#2BDEAC, #F028FD, #D8CCE6, #2F2585);
}

.pyramid-loader .wrapper .shadow {
  width: 30px;
  height: 30px;
  background: #8B5AD5;
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  margin: auto;
  transform: rotateX(90deg) translateZ(-20px);
  filter: blur(6px);
}
.content {
  flex: 1;
  padding: 2rem;
  overflow: auto;
  background: #f4f7fb;
}

/* 用户信息区域 */
.user-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 0.5rem;
}

.user-name {
  color: #0f172a;
  font-weight: 600;
  font-size: 0.9rem;
}

.btn-help {
  position: relative;
  width: auto;
  height: 32px;
  padding: 0 12px;
  outline: none;
  transition: 0.1s;
  background-color: rgba(34, 211, 238, 0.15);
  border: 2px solid #0891b2;
  font-size: 12px;
  font-weight: 600;
  color: #0891b2;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  clip-path: polygon(10% 0%, 90% 0%, 100% 30%, 100% 70%, 90% 100%, 10% 100%, 0% 70%, 0% 30%);
  box-shadow: inset 0px 0px 8px rgba(8, 145, 178, 0.3);
  white-space: nowrap;
}

.btn-help:hover {
  background-color: rgba(34, 211, 238, 0.3);
  border-color: #0e7490;
  color: #0e7490;
  box-shadow: inset 0px 0px 12px rgba(14, 116, 144, 0.5);
}

/* 使用手册弹窗样式 */
.help-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.help-modal-container {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  animation: help-modal-slide 0.3s ease-out;
}

@keyframes help-modal-slide {
  from {
    opacity: 0;
    transform: translateY(-30px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.help-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e8eef4;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-radius: 12px 12px 0 0;
}

.help-modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
}

.help-modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.help-modal-close:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #0f172a;
}

.help-modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.help-content {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.8;
  color: #334155;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.help-content h1,
.help-content h2,
.help-content h3 {
  color: #0f172a;
  margin-top: 1.5em;
  margin-bottom: 0.5em;
}

.help-content h1 {
  font-size: 20px;
  border-bottom: 2px solid #e0f2fe;
  padding-bottom: 8px;
}

.help-content h2 {
  font-size: 16px;
  color: #0891b2;
}

.help-content h3 {
  font-size: 14px;
  color: #0e7490;
}

.help-content ul {
  padding-left: 20px;
}

.help-content li {
  margin-bottom: 4px;
}

.help-modal-footer {
  display: flex;
  justify-content: center;
  padding: 16px 20px;
  border-top: 1px solid #e8eef4;
}

.btn-primary {
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  background: linear-gradient(135deg, #22d3ee 0%, #2dd4bf 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(34, 211, 238, 0.4);
}

/* Transition animations */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .help-modal-container,
.modal-leave-active .help-modal-container {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.modal-enter-from .help-modal-container,
.modal-leave-to .help-modal-container {
  opacity: 0;
  transform: translateY(-30px) scale(0.95);
}
</style>
