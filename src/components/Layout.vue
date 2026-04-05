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
        <div class="user-name">{{ user?.real_name || user?.username }}</div>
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
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'
import WelcomeModal from './WelcomeModal.vue'

const role = ref(localStorage.getItem('role'))
const user = ref({})
const router = useRouter()

const showWelcome = ref(false)
const welcomeMessage = ref('欢迎来到职面未来——就业模拟系统')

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
.user-name {
  color: #0f172a;
  font-weight: 600;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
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
</style>
