<template>
  <div class="change-password-page">
    <div class="change-password-card">
      <div class="logo-container">
        <div class="logo-shine-wrapper">
          <img src="/logo.png" alt="职面未来" class="login-logo" />
          <div class="shine-effect"></div>
        </div>
      </div>
      <h1 class="heading">首次登录</h1>
      <p class="subheading">请修改您的初始密码</p>

      <div class="notice-box">
        <p class="notice-text">
          <strong>安全提示：</strong>学生用户首次登录需将密码修改为 <strong>8位学号</strong>。
        </p>
      </div>

      <form class="form" @submit.prevent="handleChangePassword">
        <div class="form-item">
          <label>新密码</label>
          <input
            class="input-field"
            v-model="form.newPassword"
            type="password"
            placeholder="请输入8位学号作为密码"
            required
            minlength="8"
            maxlength="8"
          />
          <span class="hint">密码必须为8位数字</span>
        </div>

        <div class="form-item">
          <label>确认密码</label>
          <input
            class="input-field"
            v-model="form.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            required
          />
        </div>

        <button class="submit-button" type="submit" :disabled="submitting">
          {{ submitting ? '提交中...' : '确认修改' }}
        </button>
      </form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, getCurrentInstance } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'

const { proxy } = getCurrentInstance()
const router = useRouter()
const submitting = ref(false)

const form = reactive({
  newPassword: '',
  confirmPassword: ''
})

async function handleChangePassword() {
  if (form.newPassword !== form.confirmPassword) {
    await proxy.$alert('两次输入的密码不一致')
    return
  }

  if (form.newPassword.length !== 8) {
    await proxy.$alert('密码必须为8位')
    return
  }

  if (!/^\d{8}$/.test(form.newPassword)) {
    await proxy.$alert('密码必须为8位数字（学号）')
    return
  }

  submitting.value = true
  try {
    await request.post('/api/auth/force-change-password', {
      newPassword: form.newPassword
    })
    await proxy.$alert('密码修改成功，请重新登录')
    // 清除登录信息，跳转到登录页
    localStorage.clear()
    sessionStorage.clear()
    router.push('/login')
  } catch (error) {
    await proxy.$alert(error.response?.data?.message || '修改失败')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.change-password-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: url('/bjt.jpg') center/cover no-repeat;
}

.change-password-card {
  width: 100%;
  max-width: 420px;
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
  width: 100px;
  height: 100px;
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
  font-size: 28px;
  color: rgb(16, 137, 211);
}

.subheading {
  text-align: center;
  font-size: 14px;
  color: #666666;
  margin-bottom: 20px;
}

.notice-box {
  background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
  border: 1px solid #ffcc80;
  border-radius: 12px;
  padding: 15px;
  margin-bottom: 25px;
}

.notice-text {
  margin: 0;
  font-size: 13px;
  color: #e65100;
  line-height: 1.6;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.form-item {
  display: flex;
  flex-direction: column;
}

.form-item label {
  font-size: 14px;
  color: #555;
  margin-bottom: 8px;
  font-weight: 500;
}

.form-item .hint {
  font-size: 12px;
  color: #999;
  margin-top: 5px;
}

.input-field {
  width: 100%;
  background: white;
  border: none;
  padding: 15px 20px;
  border-radius: 20px;
  box-shadow: #cff0ff 0px 10px 10px -5px;
  border-inline: 2px solid transparent;
  font-size: 15px;
  box-sizing: border-box;
}

.input-field::placeholder {
  color: rgb(170, 170, 170);
}

.input-field:focus {
  outline: none;
  border-inline: 2px solid #12B1D1;
}

.submit-button {
  display: block;
  width: 100%;
  font-weight: bold;
  background: linear-gradient(45deg, rgb(16, 137, 211) 0%, rgb(18, 177, 209) 100%);
  color: white;
  padding: 15px;
  margin-top: 10px;
  border-radius: 20px;
  box-shadow: rgba(133, 189, 215, 0.88) 0px 20px 10px -15px;
  border: none;
  transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
  cursor: pointer;
  font-size: 16px;
}

.submit-button:hover:not(:disabled) {
  transform: scale(1.03);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 23px 10px -20px;
}

.submit-button:active:not(:disabled) {
  transform: scale(0.95);
  box-shadow: rgba(133, 189, 215, 0.88) 0px 15px 10px -10px;
}

.submit-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
