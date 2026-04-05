<template>
  <div class="login-page">
    <div class="login-card">
      <div class="logo-container">
        <div class="logo-shine-wrapper">
          <img src="/logo.png" alt="职面未来" class="login-logo" />
          <div class="shine-effect"></div>
        </div>
      </div>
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
  try {
    const res = await request.post('/api/auth/login', form)
    localStorage.setItem('token', res.token)
    localStorage.setItem('role', res.role)
    localStorage.setItem('real_name', res.real_name || '')
    localStorage.setItem('username', res.username || '')

    // 检查是否需要强制修改密码（学生首次登录）
    if (res.require_password_change) {
      router.push('/change-password')
      return
    }

    router.push('/')
  } catch (error) {
    alert(error.response?.data?.message || '登录失败')
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: url('/bjt.jpg') center/cover no-repeat;
  position: relative;
  overflow: hidden;
}

/* 背景扫光效果 */
.login-page::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    105deg,
    transparent 40%,
    rgba(255, 255, 255, 0.15) 50%,
    transparent 60%
  );
  animation: bg-shine 6s ease-in-out infinite;
  pointer-events: none;
}

@keyframes bg-shine {
  0% {
    transform: translateX(-100%) skewX(-15deg);
  }
  100% {
    transform: translateX(200%) skewX(-15deg);
  }
}

.login-card {
  width: 100%;
  max-width: 380px;
  background: linear-gradient(0deg, rgb(255, 255, 255) 0%, rgb(244, 247, 251) 100%);
  border-radius: 40px;
  padding: 35px 40px;
  border: 5px solid rgb(255, 255, 255);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 30px 30px -20px;
}

/* Logo容器 */
.logo-container {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
}

.logo-shine-wrapper {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(16, 137, 211, 0.2);
}

.login-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #fff;
  padding: 10px;
  border-radius: 50%;
}

/* 扫光效果 */
.shine-effect {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.4) 50%,
    rgba(255, 255, 255, 0) 100%
  );
  animation: shine 3s infinite;
  pointer-events: none;
}

@keyframes shine {
  0% {
    left: -100%;
  }
  50%, 100% {
    left: 100%;
  }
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
  box-shadow: rgba(133, 189, 215, 0.88) 0px 20px 10px -15px;
  border: none;
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
  cursor: pointer;
  font-size: 16px;
}

.login-button:hover {
  transform: scale(1.03);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 23px 10px -20px;
}

.login-button:active {
  transform: scale(0.95);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 15px 10px -10px;
}
</style>
