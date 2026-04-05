<template>
  <Teleport to="body">
    <Transition name="profile">
      <div v-if="visible" class="profile-overlay">
        <div class="profile-card" @click.stop>
          <!-- 背景渐变 -->
          <div class="card-background"></div>

          <!-- 内容区域 -->
          <div class="card-content">
            <!-- Logo区域 -->
            <div class="logo-section">
              <div class="logo-ring">
                <img src="/logo.png" alt="职面未来" class="profile-logo" />
              </div>
            </div>

            <!-- 标题 -->
            <h2 class="profile-title">完善个人信息</h2>
            <p class="profile-subtitle">首次登录请填写以下信息，以便教师更好地了解您</p>

            <!-- 表单 -->
            <div class="form-section">
              <div class="form-row">
                <div class="form-item">
                  <label>真实姓名 <span class="required">*</span></label>
                  <input
                    class="input"
                    v-model="form.real_name"
                    placeholder="请输入真实姓名"
                    maxlength="20"
                  />
                </div>
                <div class="form-item">
                  <label>专业 <span class="required">*</span></label>
                  <input
                    class="input"
                    v-model="form.major"
                    placeholder="如：信息安全技术应用"
                    maxlength="30"
                  />
                </div>
              </div>

              <div class="form-row">
                <div class="form-item">
                  <label>毕业学校 <span class="required">*</span></label>
                  <input
                    class="input"
                    v-model="form.school"
                    placeholder="如：某某职业技术学院"
                    maxlength="40"
                  />
                </div>
                <div class="form-item">
                  <label>擅长技能 <span class="required">*</span></label>
                  <input
                    class="input"
                    v-model="form.skills"
                    placeholder="如：办公软件Word、PPT"
                    maxlength="15"
                  />
                  <span class="hint">{{ form.skills.length }}/15字</span>
                </div>
              </div>

              <div class="form-row">
                <div class="form-item">
                  <label>手机号码 <span class="required">*</span></label>
                  <input
                    class="input"
                    v-model="form.phone"
                    placeholder="请输入11位手机号"
                    maxlength="11"
                    type="tel"
                  />
                </div>
                <div class="form-item">
                  <label>邮箱 <span class="required">*</span></label>
                  <input
                    class="input"
                    v-model="form.email"
                    placeholder="如：example@qq.com"
                    maxlength="50"
                    type="email"
                  />
                </div>
              </div>
            </div>

            <!-- 底部按钮 -->
            <div class="profile-footer">
              <button class="submit-btn" @click="submitProfile" :disabled="submitting">
                <span class="btn-text">{{ submitting ? '保存中...' : '确认提交' }}</span>
                <span class="btn-shine"></span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, reactive } from 'vue'
import request from '../utils/request.js'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'success'])

const submitting = ref(false)
const form = reactive({
  real_name: '',
  major: '',
  skills: '',
  phone: '',
  email: '',
  school: ''
})

async function submitProfile() {
  // 验证必填字段
  if (!form.real_name.trim()) {
    alert('请填写真实姓名')
    return
  }
  if (!form.major.trim()) {
    alert('请填写专业')
    return
  }
  if (!form.school.trim()) {
    alert('请填写毕业学校')
    return
  }
  if (!form.skills.trim()) {
    alert('请填写擅长技能')
    return
  }
  if (form.skills.length > 15) {
    alert('擅长技能不能超过15字')
    return
  }
  if (!form.phone.trim()) {
    alert('请填写手机号码')
    return
  }
  if (!/^1[3-9]\d{9}$/.test(form.phone)) {
    alert('请输入正确的11位手机号码')
    return
  }
  if (!form.email.trim()) {
    alert('请填写邮箱')
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
    alert('请输入正确的邮箱地址')
    return
  }

  submitting.value = true
  try {
    await request.put('/api/users/me/profile', {
      real_name: form.real_name.trim(),
      major: form.major.trim(),
      skills: form.skills.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      school: form.school.trim()
    })
    emit('success')
    resetForm()
  } catch (error) {
    const msg = error.response?.data?.message || '保存失败，请重试'
    alert(msg)
  } finally {
    submitting.value = false
  }
}

function resetForm() {
  form.real_name = ''
  form.major = ''
  form.skills = ''
  form.phone = ''
  form.email = ''
  form.school = ''
}
</script>

<style scoped>
.profile-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 23, 42, 0.8);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10001;
  padding: 1rem;
}

/* 卡片主体 */
.profile-card {
  position: relative;
  width: 560px;
  max-height: 90vh;
  background: rgba(255, 255, 255, 0.98);
  border-radius: 24px;
  overflow: hidden;
  box-shadow:
    0 25px 50px -12px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(255, 255, 255, 0.5) inset;
  animation: card-enter 0.5s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* 背景渐变 */
.card-background {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  opacity: 0.08;
}

/* 内容区域 */
.card-content {
  position: relative;
  z-index: 10;
  padding: 2rem 2.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow-y: auto;
  max-height: 90vh;
}

/* Logo区域 */
.logo-section {
  margin-bottom: 1rem;
}

.logo-ring {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  padding: 3px;
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
}

.profile-logo {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: contain;
  background: white;
  padding: 6px;
}

/* 标题 */
.profile-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 0.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-align: center;
}

.profile-subtitle {
  font-size: 0.875rem;
  color: #64748b;
  margin: 0 0 1.5rem;
  text-align: center;
}

/* 表单区域 */
.form-section {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-item label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.form-item .required {
  color: #ef4444;
}

.form-item .hint {
  font-size: 0.75rem;
  color: #9ca3af;
  text-align: right;
}

.input {
  padding: 0.625rem 0.875rem;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.875rem;
  transition: all 0.2s ease;
  background: white;
}

.input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.input::placeholder {
  color: #9ca3af;
}

/* 底部按钮 */
.profile-footer {
  margin-top: 1.5rem;
  width: 100%;
  display: flex;
  justify-content: center;
}

.submit-btn {
  position: relative;
  padding: 0.75rem 3rem;
  font-size: 1rem;
  font-weight: 600;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  background-size: 200% 200%;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

.submit-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-text {
  position: relative;
  z-index: 1;
}

.btn-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  transition: left 0.5s ease;
}

.submit-btn:hover .btn-shine {
  left: 100%;
}

/* 过渡动画 */
.profile-enter-active,
.profile-leave-active {
  transition: opacity 0.3s ease;
}

.profile-enter-from,
.profile-leave-to {
  opacity: 0;
}

.profile-enter-active .profile-card,
.profile-leave-active .profile-card {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.profile-enter-from .profile-card {
  opacity: 0;
  transform: scale(0.95) translateY(20px);
}

.profile-leave-to .profile-card {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}

/* 响应式适配 */
@media (max-width: 640px) {
  .profile-card {
    width: 100%;
    max-width: 400px;
  }

  .card-content {
    padding: 1.5rem;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .profile-title {
    font-size: 1.25rem;
  }
}
</style>
