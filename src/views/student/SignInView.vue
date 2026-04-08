<template>
  <div class="signin-page">
    <h2 class="page-title">扫码签到</h2>
    
    <!-- 扫码区域 -->
    <div class="card scan-card" v-if="!signedIn && !showInterviewSelect">
      <div class="scan-header">
        <h3>扫描签到二维码</h3>
        <p class="scan-hint">请扫描管理员展示的签到二维码完成签到</p>
      </div>
      
      <!-- 扫码容器 -->
      <div id="qr-reader" class="qr-reader" ref="qrReader"></div>
      
      <!-- 扫码按钮 -->
      <button class="btn-primary btn-scan" @click="startScan" v-if="!scanning">
        <span>📷</span> 开始扫码
      </button>
      <button class="btn-secondary btn-scan" @click="stopScan" v-else>
        <span>⏹</span> 停止扫码
      </button>
    </div>

    <!-- 面试选择列表（多个面试时显示） -->
    <div class="card interview-select-card" v-if="showInterviewSelect">
      <div class="card-header">
        <h3>请选择要签到的面试</h3>
        <button class="btn-text" @click="cancelSelect">取消</button>
      </div>
      <div class="interview-list">
        <div 
          v-for="interview in interviewList" 
          :key="interview.id"
          class="interview-item"
          :class="{ 'signed': interview.signed_in }"
          @click="selectInterview(interview)"
        >
          <div class="interview-info">
            <p class="job-title">{{ interview.job_title }}</p>
            <p class="company">{{ interview.company }}</p>
            <p class="interview-time">{{ formatDateTime(interview.interview_time) }}</p>
            <p class="interview-location">{{ interview.interview_location || '待定' }}</p>
          </div>
          <div class="interview-status">
            <span v-if="interview.signed_in" class="status-tag signed">已签到</span>
            <span v-else class="status-tag">点击签到</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 签到成功 -->
    <div class="card success-card" v-if="signedIn">
      <div class="success-icon">✅</div>
      <h3>签到成功</h3>
      <div class="interview-info" v-if="signedInterview">
        <p class="info-label">面试岗位</p>
        <p class="info-value">{{ signedInterview.job_title }}</p>
        <p class="info-label">公司</p>
        <p class="info-value">{{ signedInterview.company }}</p>
        <p class="info-label">面试官</p>
        <p class="info-value">{{ signedInterview.interviewer_name || '待定' }}</p>
        <p class="info-label">面试时间</p>
        <p class="info-value">{{ formatDateTime(signedInterview.interview_time) }}</p>
        <p class="info-label">面试地点</p>
        <p class="info-value">{{ signedInterview.interview_location || '待定' }}</p>
      </div>
      <button class="btn-secondary" @click="resetScan">返回签到</button>
    </div>

    <!-- 加载中 -->
    <div class="loading-overlay" v-if="loading">
      <div class="loading-spinner"></div>
      <p>签到验证中...</p>
    </div>

    <!-- 提示弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div class="modal-overlay" v-if="showError">
          <div class="modal-container">
            <div class="modal-header">
              <h3>提示</h3>
            </div>
            <div class="modal-body">
              <p>{{ errorMessage }}</p>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="showError = false">确定</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Html5Qrcode } from 'html5-qrcode'
import request from '../../utils/request.js'

const scanning = ref(false)
const loading = ref(false)
const signedIn = ref(false)
const signedInterview = ref(null)
const showError = ref(false)
const errorMessage = ref('')
const showInterviewSelect = ref(false)
const interviewList = ref([])

let html5QrCode = null

async function startScan() {
  if (scanning.value) return
  
  try {
    html5QrCode = new Html5Qrcode('qr-reader')
    
    await html5QrCode.start(
      { facingMode: 'environment' },
      {
        fps: 10,
        qrbox: { width: 250, height: 250 }
      },
      onScanSuccess,
      onScanFailure
    )
    
    scanning.value = true
  } catch (err) {
    console.error('启动扫码失败:', err)
    showErrorMessage('无法访问摄像头，请检查权限设置')
  }
}

async function stopScan() {
  if (html5QrCode && scanning.value) {
    try {
      await html5QrCode.stop()
      scanning.value = false
    } catch (err) {
      console.error('停止扫码失败:', err)
    }
  }
}

function onScanSuccess(decodedText) {
  // 扫码成功后自动签到
  verifySignIn()
}

function onScanFailure(error) {
  // 扫码失败，忽略
}

async function verifySignIn(interviewId = null) {
  loading.value = true
  await stopScan()
  
  try {
    const res = await request.post('/api/signin/verify', { interview_id: interviewId })
    
    if (res.success) {
      if (res.has_multiple) {
        // 有多个面试，显示选择
        interviewList.value = res.interviews
        showInterviewSelect.value = true
      } else {
        // 只有一个面试，签到成功
        signedIn.value = true
        signedInterview.value = res.interview
      }
    }
  } catch (error) {
    showErrorMessage(error.response?.data?.message || '签到失败')
  } finally {
    loading.value = false
  }
}

function selectInterview(interview) {
  if (interview.signed_in) {
    showErrorMessage('该面试已签到')
    return
  }
  verifySignIn(interview.id)
}

function cancelSelect() {
  showInterviewSelect.value = false
  interviewList.value = []
}

function showErrorMessage(msg) {
  errorMessage.value = msg
  showError.value = true
}

function resetScan() {
  signedIn.value = false
  signedInterview.value = null
  showInterviewSelect.value = false
  interviewList.value = []
}

function formatDateTime(dt) {
  if (!dt) return '-'
  const d = new Date(dt)
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  // 页面加载时自动触发扫码
  setTimeout(() => {
    startScan()
  }, 500)
})

onUnmounted(() => {
  stopScan()
})
</script>

<style scoped>
.signin-page {
  padding: 0;
}

.scan-card {
  padding: 1.25rem;
}

.scan-header {
  text-align: center;
  margin-bottom: 1rem;
}

.scan-header h3 {
  margin: 0 0 0.5rem;
  font-size: 1.125rem;
  color: #333;
}

.scan-hint {
  margin: 0;
  font-size: 0.875rem;
  color: #666;
}

.qr-reader {
  width: 100%;
  max-width: 300px;
  height: 300px;
  margin: 0 auto 1rem;
  border-radius: 12px;
  overflow: hidden;
}

.btn-scan {
  width: 100%;
  max-width: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin: 0 auto;
  padding: 0.875rem;
  font-size: 1rem;
}

/* 面试选择 */
.interview-select-card {
  padding: 0;
}

.interview-select-card .card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #eee;
}

.interview-select-card .card-header h3 {
  margin: 0;
  font-size: 1rem;
  color: #333;
}

.btn-text {
  background: none;
  border: none;
  color: #666;
  font-size: 0.875rem;
  cursor: pointer;
}

.interview-list {
  padding: 0.5rem;
}

.interview-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}

.interview-item:hover {
  background: #f5f5f5;
}

.interview-item.signed {
  opacity: 0.6;
}

.job-title {
  margin: 0 0 0.25rem;
  font-weight: 600;
  color: #333;
}

.company {
  margin: 0 0 0.25rem;
  font-size: 0.875rem;
  color: #666;
}

.interview-time {
  margin: 0 0 0.25rem;
  font-size: 0.875rem;
  color: #667eea;
}

.interview-location {
  margin: 0;
  font-size: 0.875rem;
  color: #999;
}

.status-tag {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.75rem;
  background: #667eea;
  color: #fff;
}

.status-tag.signed {
  background: #10b981;
}

/* 成功页面 */
.success-card {
  padding: 2rem;
  text-align: center;
}

.success-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.success-card h3 {
  margin: 0 0 1.5rem;
  font-size: 1.25rem;
  color: #10b981;
}

.interview-info {
  background: #f8fafc;
  border-radius: 12px;
  padding: 1.25rem;
  margin-bottom: 1.5rem;
  text-align: left;
}

.info-label {
  margin: 0;
  font-size: 0.75rem;
  color: #666;
  text-transform: uppercase;
}

.info-value {
  margin: 0 0 1rem;
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.info-value:last-child {
  margin-bottom: 0;
}

/* 加载 */
.loading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #e0e0e0;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 弹窗 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  padding: 1rem;
}

.modal-container {
  background: #fff;
  border-radius: 12px;
  width: 100%;
  max-width: 320px;
  overflow: hidden;
}

.modal-header {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  font-size: 1rem;
  color: #333;
}

.modal-body {
  padding: 1.25rem;
  text-align: center;
}

.modal-body p {
  margin: 0;
  color: #666;
}

.modal-footer {
  padding: 1rem 1.25rem;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: center;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
