<template>
  <div class="login">
    <h1>职面未来 — 就业模拟系统</h1>
    <form @submit.prevent="handleLogin">
      <input v-model="form.username" placeholder="用户名" required />
      <input v-model="form.password" type="password" placeholder="密码" required />
      <button type="submit">登录</button>
    </form>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import request from '../../utils/request.js'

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
.login { max-width: 320px; margin: 10vh auto; padding: 2rem; background: #fff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
.login h1 { text-align: center; margin-bottom: 1.5rem; }
.login input { width: 100%; padding: 0.6rem; margin-bottom: 0.8rem; border: 1px solid #ccc; border-radius: 4px; }
.login button { width: 100%; padding: 0.7rem; background: #1a1a2e; color: #fff; border: none; border-radius: 4px; cursor: pointer; }
</style>
