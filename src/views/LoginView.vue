<template>
  <div class="login-page">
    <div class="login-card">
      <div class="logo-container">
        <div class="logo-shine-wrapper">
          <img src="/logo.png" alt="职面未来" class="login-logo" />
          <div class="shine-effect"></div>
        </div>
      </div>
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
        <!-- 验证码 -->
        <div class="captcha-row">
          <input
            class="input-field captcha-input"
            v-model="form.captcha"
            type="text"
            placeholder="验证码"
            maxlength="4"
            required
          />
          <div class="captcha-box" @click="refreshCaptcha" title="点击刷新">
            <canvas ref="captchaCanvas" width="100" height="40"></canvas>
          </div>
        </div>
        <!-- 条款同意 -->
        <div class="agreement-section">
          <label class="checkbox-wrapper">
            <input type="checkbox" v-model="agreedAll" class="checkbox-input">
            <span class="checkbox-custom"></span>
            <span class="checkbox-label">
              我已阅读并同意
              <span class="link-text" @click.prevent="showTermsModal = true">《登录条款》</span>
              及
              <span class="link-text" @click.prevent="showPrivacyModal = true">《隐私政策》</span>
            </span>
          </label>
        </div>

        <button
          class="login-button"
          type="submit"
          :disabled="!agreedAll"
          :class="{ 'disabled': !agreedAll }"
        >
          登录
        </button>
      </form>

      <!-- 登录条款弹窗 -->
      <Teleport to="body">
        <div v-if="showTermsModal" class="modal-overlay" @click="showTermsModal = false">
          <div class="modal-content terms-modal" @click.stop>
            <div class="modal-header">
              <h3>登录条款</h3>
              <button class="close-btn" @click="showTermsModal = false">×</button>
            </div>
            <div class="modal-body">
              <div class="terms-text">
                <h4>职面未来学生端 · 用户登录与使用条款</h4>
                <p class="version">生效日期：2026年04月05日 版本：V1.4</p>

                <h5>一、账号与登录</h5>
                <p>本平台登录账号为<strong>8位学号</strong>，初始密码由系统统一分配，用户须首次登录后立即修改初始密码。</p>
                <p>用户对账号、密码负有妥善保管义务，因密码泄露、账号共享、设备丢失造成的一切后果由用户自行承担。</p>
                <p>登录仅限本人使用，禁止转借、出租、出售、共用账号，一经发现平台有权暂停或终止服务。</p>

                <h5>二、用户行为规范</h5>
                <p>不得上传虚假、伪造、侵权、涉密、违法内容，简历须为本人真实信息。</p>
                <p>不得利用平台进行刷分、恶意投递、批量操作、干扰系统正常运行。</p>
                <p>不得攻击、入侵、爬取、篡改平台数据，不得破坏平台服务。</p>
                <p>上传简历仅支持PDF格式，上传期间不得关闭或刷新页面。</p>

                <h5>三、服务说明</h5>
                <p>本平台为<strong>教学模拟实训系统</strong>，所有岗位、招聘、投递均为模拟，非真实就业服务。</p>
                <p>模拟投递规则：每人最多投递5个岗位，岗位招满即停止投递。</p>
                <p>成绩由简历评分（30%）+ 模拟面试成绩（70%）组成，为教学评价使用。</p>

                <h5>四、信息与隐私</h5>
                <p>用户使用平台即同意平台按《隐私政策》收集、使用、存储必要信息。</p>
                <p>平台依法保护用户信息，非经法律许可或用户同意不向第三方泄露。</p>

                <h5>五、免责声明</h5>
                <p>用户因自身操作失误、密码保管不善、网络问题、设备问题导致的损失，平台不承担责任。</p>
                <p>因不可抗力、网络故障、第三方攻击导致的服务中断，平台不承担违约赔偿。</p>

                <h5>六、同意确认</h5>
                <p>用户登录并使用本平台，即表示已阅读、理解并完全同意本登录与使用条款全部内容。</p>

                <p class="footer-text">职面未来系统开发者 · 2026年4月5日</p>
              </div>
            </div>
          </div>
        </div>
      </Teleport>

      <!-- 隐私政策弹窗 -->
      <Teleport to="body">
        <div v-if="showPrivacyModal" class="modal-overlay" @click="showPrivacyModal = false">
          <div class="modal-content terms-modal" @click.stop>
            <div class="modal-header">
              <h3>隐私政策</h3>
              <button class="close-btn" @click="showPrivacyModal = false">×</button>
            </div>
            <div class="modal-body">
              <div class="terms-text">
                <h4>职面未来 学生用户隐私政策</h4>
                <p class="version">生效日期：2026年04月05日 版本号：V1.1</p>

                <h5>1. 政策说明与适用范围</h5>
                <p>本隐私政策适用于访问及使用职面未来学生端的全体学生用户，用于规范个人信息的收集、使用、存储、保护及共享行为。</p>
                <p>本平台为<strong>教学模拟就业实训平台</strong>，提供简历上传、AI评分、教师复核、模拟面试、岗位投递、成绩查询等教学服务，不开展真实招聘、不向企业推送真实求职信息。</p>

                <h5>2. 我们收集的个人信息</h5>
                <ul>
                  <li>学号（8位，作为登录账号）</li>
                  <li>姓名、班级、专业</li>
                  <li>联系方式（用于账号找回、教学通知）</li>
                  <li>登录密码（加密存储）</li>
                  <li>上传的PDF格式简历全文</li>
                  <li>教育背景、技能证书、项目经历、实习经历</li>
                  <li>模拟投递岗位记录、投递时间、投递次数</li>
                  <li>简历AI评分、教师复核结果</li>
                  <li>模拟面试成绩、分项得分</li>
                  <li>综合成绩、排名、实训报告</li>
                </ul>

                <h5>3. 信息使用目的与规则</h5>
                <ul>
                  <li>完成用户身份核验、密码重置、账号安全管理</li>
                  <li>提供简历上传、解析、AI初评、教师复核评分</li>
                  <li>开展模拟面试、打分、成绩计算、综合排名</li>
                  <li>提供模拟岗位投递、投递限制、状态同步</li>
                  <li>教学统计、实训分析、教学质量改进</li>
                  <li>防范账号盗用、恶意投递、数据篡改、系统攻击</li>
                </ul>

                <h5>4. 信息存储与安全保护</h5>
                <p>所有数据存储于平台独立服务器，仅限教学实训使用，不用于商业用途。</p>
                <p>采用加密传输（HTTPS）、密码加密存储、访问权限控制。</p>
                <p>建立日志审计、操作留痕、异常监测机制。</p>
                <p>如发生数据安全事件，将按规定启动应急并通知用户。</p>

                <h5>5. 信息共享与第三方说明</h5>
                <p>不向任何企业、机构、个人出售、出租、泄露用户个人信息。</p>
                <p>仅在以下情形可共享或披露：用户主动公开的投递行为（平台内可见）、授课教师在教学评分范围内查看、法律法规要求提供。</p>
                <p>本平台<strong>不接入第三方广告、统计、推送服务</strong>。</p>

                <h5>6. 用户的权利</h5>
                <ul>
                  <li>查看、更正个人账号信息</li>
                  <li>上传、替换、删除PDF简历</li>
                  <li>查询模拟投递记录、岗位状态</li>
                  <li>查询简历成绩、面试成绩、综合成绩</li>
                  <li>修改登录密码、保护账号安全</li>
                </ul>

                <h5>7. 简历与模拟投递特别声明</h5>
                <p>平台内所有岗位均为模拟教学使用，<strong>非真实招聘</strong>。</p>
                <p>简历仅用于平台内AI评分、教师评审，不对外转发、不进入真实企业库。</p>
                <p>每人最多投递5个岗位、招满不可投递为模拟规则，不产生真实劳动关系。</p>

                <h5>8. 成绩与评分数据说明</h5>
                <p>成绩构成：简历成绩30% + 模拟面试成绩70%。</p>
                <p>面试原始分：表达能力20分、专业知识30分、应变能力30分、职业素养20分，满分100分。</p>
                <p>成绩数据仅用于实训教学、结业参考，不对外公开排名与隐私信息。</p>

                <h5>9. 联系与反馈渠道</h5>
                <p>如你有隐私政策疑问、信息查询、删除申请、投诉建议：</p>
                <p>平台内：系统反馈 / 意见留言</p>
                <p>方式：提交姓名 + 学号 + 问题说明</p>

                <p class="footer-text">职面未来系统开发者 · 2026年4月4日</p>
              </div>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>

<script setup>
import { reactive, getCurrentInstance, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'

const { proxy } = getCurrentInstance()
const form = reactive({ username: '', password: '', captcha: '' })
const router = useRouter()
const captchaCanvas = ref(null)
const captchaCode = ref('')

// 条款和政策弹窗
const showTermsModal = ref(false)
const showPrivacyModal = ref(false)

// 条款同意状态
const agreedAll = ref(false)

// 生成随机验证码
function generateCaptcha() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

// 绘制验证码
function drawCaptcha() {
  const canvas = captchaCanvas.value
  if (!canvas) return

  const ctx = canvas.getContext('2d')
  const code = generateCaptcha()
  captchaCode.value = code

  // 清空画布
  ctx.fillStyle = '#f4f7fb'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // 绘制干扰线
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `hsl(${Math.random() * 360}, 50%, 70%)`
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height)
    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height)
    ctx.stroke()
  }

  // 绘制验证码文字
  const fontSize = 24
  ctx.font = `bold ${fontSize}px Arial`
  ctx.textBaseline = 'middle'

  for (let i = 0; i < code.length; i++) {
    const x = 15 + i * 20
    const y = canvas.height / 2 + Math.random() * 6 - 3
    const angle = (Math.random() - 0.5) * 0.4

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = `hsl(${200 + Math.random() * 60}, 70%, 45%)`
    ctx.fillText(code[i], 0, 0)
    ctx.restore()
  }

  // 绘制干扰点
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = `hsl(${Math.random() * 360}, 50%, 60%)`
    ctx.beginPath()
    ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, 1, 0, Math.PI * 2)
    ctx.fill()
  }
}

// 刷新验证码
function refreshCaptcha() {
  form.captcha = ''
  drawCaptcha()
}

// 显示自动消失的提示
function showToast(message, duration = 3000) {
  const toast = document.createElement('div')
  toast.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 12px 24px;
    border-radius: 8px;
    font-size: 14px;
    z-index: 99999;
    animation: fadeIn 0.3s ease;
  `
  toast.textContent = message
  document.body.appendChild(toast)

  setTimeout(() => {
    toast.style.animation = 'fadeOut 0.3s ease'
    setTimeout(() => {
      document.body.removeChild(toast)
    }, 300)
  }, duration)
}

async function handleLogin() {
  // 验证验证码是否填写
  if (!form.captcha || form.captcha.trim() === '') {
    showToast('请输入验证码')
    return
  }

  // 验证验证码
  if (form.captcha.toUpperCase() !== captchaCode.value) {
    showToast('验证码错误，请重新输入')
    refreshCaptcha()
    return
  }

  try {
    const res = await request.post('/api/auth/login', {
      username: form.username,
      password: form.password
    })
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
    await proxy.$alert(error.response?.data?.message || '登录失败')
    refreshCaptcha()
  }
}

onMounted(() => {
  drawCaptcha()
})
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

.login-button:disabled,
.login-button.disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
  box-shadow: rgba(133, 189, 215, 0.5) 0px 20px 10px -15px;
}

.login-button:disabled:hover,
.login-button.disabled:hover {
  transform: none;
  box-shadow: rgba(133, 189, 215, 0.5) 0px 20px 10px -15px;
}

/* 验证码样式 */
.captcha-row {
  display: flex;
  gap: 10px;
  margin-top: 15px;
  align-items: center;
}

.captcha-input {
  flex: 1;
  margin-top: 0 !important;
  text-transform: uppercase;
  letter-spacing: 4px;
  font-weight: 600;
}

.captcha-box {
  width: 100px;
  height: 46px;
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  transition: all 0.2s;
  background: #f4f7fb;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);
}

.captcha-box:hover {
  border-color: #1089d3;
  box-shadow: 0 0 12px rgba(16, 137, 211, 0.2);
}

.captcha-box canvas {
  width: 100%;
  height: 100%;
  display: block;
}

/* 条款同意区域 */
.agreement-section {
  margin-top: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 自定义复选框 - 参考 Uiverse.io */
.checkbox-wrapper {
  display: flex;
  align-items: center;
  cursor: pointer;
  position: relative;
  padding-left: 32px;
  user-select: none;
}

.checkbox-input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.checkbox-custom {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  height: 20px;
  width: 20px;
  background-color: #fff;
  border: 2px solid #ddd;
  border-radius: 6px;
  transition: all 0.25s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.checkbox-wrapper:hover .checkbox-custom {
  border-color: #1089d3;
  box-shadow: 0 2px 8px rgba(16, 137, 211, 0.2);
}

.checkbox-input:checked ~ .checkbox-custom {
  background: linear-gradient(45deg, rgb(16, 137, 211) 0%, rgb(18, 177, 209) 100%);
  border-color: rgb(16, 137, 211);
  box-shadow: 0 4px 12px rgba(16, 137, 211, 0.3);
}

.checkbox-custom::after {
  content: '';
  position: absolute;
  display: none;
  left: 5px;
  top: 2px;
  width: 5px;
  height: 9px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
  animation: checkmark 0.3s ease forwards;
}

.checkbox-input:checked ~ .checkbox-custom::after {
  display: block;
}

@keyframes checkmark {
  0% {
    transform: rotate(45deg) scale(0);
    opacity: 0;
  }
  50% {
    transform: rotate(45deg) scale(1.2);
    opacity: 1;
  }
  100% {
    transform: rotate(45deg) scale(1);
    opacity: 1;
  }
}

.checkbox-label {
  font-size: 13px;
  color: #666;
  line-height: 1.4;
  white-space: nowrap;
}

.link-text {
  color: rgb(16, 137, 211);
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  text-decoration: none;
}

.link-text:hover {
  color: rgb(18, 177, 209);
  text-decoration: underline;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 16px;
  width: 100%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  font-size: 18px;
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f5f5f5;
  color: #666;
}

.modal-body {
  padding: 0;
  overflow: hidden;
}

.terms-text {
  padding: 20px;
  max-height: calc(80vh - 60px);
  overflow-y: auto;
  line-height: 1.6;
  color: #444;
}

.terms-text h4 {
  margin: 0 0 8px 0;
  font-size: 16px;
  color: #333;
}

.terms-text .version {
  font-size: 12px;
  color: #999;
  margin-bottom: 16px;
}

.terms-text h5 {
  margin: 16px 0 8px 0;
  font-size: 14px;
  color: #1089d3;
}

.terms-text p {
  margin: 8px 0;
  font-size: 13px;
}

.terms-text ul {
  margin: 8px 0;
  padding-left: 20px;
}

.terms-text li {
  margin: 4px 0;
  font-size: 13px;
}

.terms-text .footer-text {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid #eee;
  font-size: 12px;
  color: #999;
  text-align: center;
}

/* Toast 提示动画 */
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes fadeOut {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .modal-content {
    max-width: 100%;
    max-height: 85vh;
    border-radius: 12px;
  }

  .terms-text {
    padding: 16px;
    max-height: calc(85vh - 60px);
  }

  .terms-text h4 {
    font-size: 15px;
  }

  .terms-text h5 {
    font-size: 13px;
  }

  .terms-text p,
  .terms-text li {
    font-size: 12px;
  }

  .agreement-section {
    gap: 10px;
  }

  .checkbox-label {
    font-size: 11px;
    white-space: nowrap;
  }

  .checkbox-wrapper {
    padding-left: 28px;
  }

  .checkbox-custom {
    height: 18px;
    width: 18px;
  }

  .checkbox-custom::after {
    left: 4px;
    top: 1px;
    width: 4px;
    height: 8px;
  }

  .captcha-row {
    gap: 8px;
  }

  .captcha-box {
    width: 90px;
    height: 42px;
  }

  .captcha-input {
    font-size: 14px;
    letter-spacing: 3px;
  }
}
</style>
