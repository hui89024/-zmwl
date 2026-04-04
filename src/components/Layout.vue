<template>
  <div class="layout">
    <aside class="sidebar">
      <h2>职面未来</h2>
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
        <span>{{ user?.real_name || user?.username }}</span>
        <button @click="logout">退出</button>
      </div>
    </aside>
    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'

const role = ref(localStorage.getItem('role'))
const user = ref({})
const router = useRouter()

onMounted(async () => {
  try { user.value = await request.get('/api/auth/me') } catch {}
})

function logout() {
  localStorage.clear()
  router.push('/login')
}
</script>

<style scoped>
.layout { display: flex; height: 100vh; }
.sidebar { width: 200px; background: #1a1a2e; color: #fff; display: flex; flex-direction: column; padding: 1rem; }
.sidebar h2 { margin-bottom: 1rem; font-size: 1.2rem; }
.sidebar nav a { display: block; color: #ddd; text-decoration: none; padding: 0.5rem 0; }
.sidebar nav a.router-link-active { color: #4fc3f7; font-weight: bold; }
.logout { margin-top: auto; font-size: 0.85rem; }
.logout button { margin-top: 0.5rem; }
.content { flex: 1; padding: 1.5rem; overflow: auto; background: #f5f5f5; }
</style>
