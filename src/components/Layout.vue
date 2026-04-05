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
  background: #ffffff;
  border-right: 1px solid #e8eef4;
  display: flex;
  flex-direction: column;
  padding: 1.5rem 0;
}
.logo {
  padding: 0 1.5rem 1.5rem;
}
.logo img {
  width: 100%;
  max-width: 180px;
  height: auto;
}
.sidebar nav a {
  display: block;
  color: #4a5568;
  text-decoration: none;
  padding: 0.75rem 1rem;
  margin: 4px 12px;
  border-radius: 12px;
  font-weight: 500;
  transition: background-color 0.2s ease, color 0.2s ease;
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
