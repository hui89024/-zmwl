<template>
  <div>
    <h2 class="page-title">我的简历</h2>
    <div class="card">
      <div
        class="upload-drag-area"
        :class="{ 'drag-over': isDragOver, 'has-file': file }"
        @click="triggerFileInput"
        @drop.prevent="handleDrop"
        @dragover.prevent="isDragOver = true"
        @dragleave.prevent="isDragOver = false"
      >
        <input
          ref="fileInput"
          type="file"
          accept=".pdf"
          @change="onFileChange"
          style="display: none"
        />
        <div v-if="!file" class="upload-placeholder">
          <svg class="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <div class="upload-text">点击上传，或将文件拖拽到此处</div>
          <div class="upload-hint">仅支持PDF格式</div>
        </div>
        <div v-else class="upload-preview">
          <svg class="file-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div class="file-name">{{ file.name }}</div>
          <button class="btn-text" @click.stop="clearFile">重新选择</button>
        </div>
      </div>
      <button class="btn-primary btn-upload" @click="upload" :disabled="!file">
        <span v-if="uploading">上传中...</span>
        <span v-else>确认上传</span>
      </button>
      <div class="upload-note">上传后等待教师评分</div>
    </div>

    <!-- 上传中弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="uploading" class="uploading-overlay">
          <div class="uploading-modal">
            <!-- 心电图动画 -->
            <div class="heart-rate-container">
              <svg class="heart-rate-svg" viewBox="0 0 150 73" preserveAspectRatio="none">
                <path class="heart-rate-line" d="M0,36.5 L30,36.5 L40,36.5 L45,20 L55,55 L60,36.5 L65,36.5 L70,36.5 L75,10 L85,60 L90,36.5 L95,36.5 L100,36.5 L105,25 L110,45 L115,36.5 L150,36.5" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <div class="fade-in"></div>
              <div class="fade-out"></div>
            </div>
            <div class="uploading-text">简历上传中</div>
            <div class="uploading-hint">时间有点长请勿刷新或退出当前页面，否则会上传失败！！！</div>
            <div class="uploading-wait">已经用时{{ countdown }}秒...</div>
          </div>
        </div>
      </Transition>
    </Teleport>
    <div class="card table-responsive resume-list" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>文件名</th><th>简历评分</th><th>老师意见</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="r in list" :key="r.id">
            <td>{{ decodeFileName(r.file_name) }}</td>
            <td>
              <span v-if="r.adjusted_score !== null && r.adjusted_score !== undefined" class="score">
                {{ Number(r.adjusted_score).toFixed(2) }}
              </span>
              <span v-else class="text-muted">待评分</span>
            </td>
            <td>
              <template v-if="hasValidSuggestion(r.ai_suggestion)">
                <button class="btn-link" @click="viewSuggestion(r)">查看意见</button>
              </template>
              <span v-else class="text-muted">-</span>
            </td>
            <td>
              <template v-if="hasValidSuggestion(r.ai_suggestion) && r.ai_suggestion.includes('[需要修改]')">
                <button class="btn-success btn-xs" @click="reuploadFromList(r)">重新上传</button>
              </template>
              <template v-else>
                <button class="btn-danger btn-xs" @click="del(r.id)">删除</button>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 老师意见弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showSuggestionModal" class="modal-overlay" @click="showSuggestionModal = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>老师意见</h3>
              <button class="modal-close" @click="showSuggestionModal = false">&times;</button>
            </div>
            <div class="modal-body">
              <div class="suggestion-content">{{ currentSuggestion }}</div>
              <!-- 只有老师勾选"需要修改"时才显示重新上传按钮 -->
              <div v-if="currentSuggestion && hasValidSuggestion(currentSuggestion) && currentSuggestion.includes('[需要修改]')" class="reupload-hint">
                <p>教师要求修改简历，请重新上传新版本。</p>
                <button class="btn-secondary btn-reupload" @click="reuploadFromSuggestion">重新上传简历</button>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="showSuggestionModal = false">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const list = ref([])
const file = ref(null)
const fileInput = ref(null)
const isDragOver = ref(false)
const uploading = ref(false)
const countdown = ref(60)
let countdownTimer = null

// 老师意见弹窗
const showSuggestionModal = ref(false)
const currentSuggestion = ref('')
const currentResumeId = ref(null) // 当前查看意见的简历ID
const uploadMode = ref('normal') // 'normal' 或 'suggestion'（从意见修改）

// 查看意见
function viewSuggestion(resume) {
  currentSuggestion.value = resume.ai_suggestion
  currentResumeId.value = resume.id
  uploadMode.value = 'normal'
  // 总是显示意见弹窗
  showSuggestionModal.value = true
}

// 从意见弹窗重新上传
function reuploadFromSuggestion() {
  showSuggestionModal.value = false
  if (currentResumeId.value) {
    uploadMode.value = 'suggestion'
    triggerFileInput()
  } else {
    proxy.$alert?.('无法确定要替换的简历，请重试')
  }
}

// 从列表直接重新上传
function reuploadFromList(resume) {
  currentResumeId.value = resume.id
  uploadMode.value = 'suggestion'
  triggerFileInput()
}

onMounted(() => load())

onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
})

async function load() {
  try {
    const res = await request.get('/api/resumes')
    // 过滤掉已删除的简历，只显示存在的
    const data = Array.isArray(res) ? res : (res.data || res.items || [])
    list.value = data.filter(r => r && r.status !== 'deleted' && !r.deleted_at)
  } catch (error) {
    console.error('加载简历失败:', error)
    list.value = []
  }
}

function triggerFileInput() {
  if (fileInput.value) {
    fileInput.value.click()
  } else {
    proxy.$alert?.('文件选择器未准备好，请刷新页面重试')
  }
}

function handleDrop(e) {
  isDragOver.value = false
  const droppedFile = e.dataTransfer.files[0]
  if (droppedFile) {
    const validTypes = ['application/pdf']
    if (validTypes.includes(droppedFile.type) || /\.pdf$/i.test(droppedFile.name)) {
      file.value = droppedFile
    } else {
      proxy.$alert?.('仅支持 PDF 格式的文件')
    }
  }
}

function onFileChange(e) {
  const selectedFile = e.target.files[0]
  if (selectedFile) {
    file.value = selectedFile
    // 如果是从重新上传按钮触发，直接自动上传
    if (uploadMode.value === 'suggestion') {
      upload()
    }
  }
  // 重置文件输入框，允许选择相同文件
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

function clearFile() {
  file.value = null
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// 解码文件名，处理乱码问题
function decodeFileName(fileName) {
  if (!fileName) return '未命名文件'
  try {
    // 尝试解码 URI 编码的文件名
    return decodeURIComponent(fileName)
  } catch {
    // 如果解码失败，返回原始文件名
    return fileName
  }
}

// 检查是否有有效的教师评价（排除AI错误消息）
function hasValidSuggestion(aiSuggestion) {
  if (!aiSuggestion || aiSuggestion.trim() === '') return false
  // 排除AI评估失败的错误消息
  if (aiSuggestion.includes('AI evaluation failed')) return false
  if (aiSuggestion.includes('AI not configured')) return false
  if (aiSuggestion.includes('Parse failed')) return false
  return true
}

async function upload() {
  if (!file.value) return
  uploading.value = true
  countdown.value = 0
  // 启动计时器
  countdownTimer = setInterval(() => {
    countdown.value++
  }, 1000)
  try {
    const fd = new FormData()
    fd.append('file', file.value)
    
    // 如果学生已有简历且不是从意见弹窗触发上传，则标记为学生主动修改
    if (list.value.length > 0 && uploadMode.value === 'normal') {
      fd.append('modification_type', 'student_modified')
    } else if (uploadMode.value === 'suggestion') {
      // 从意见弹窗重新上传，标记为根据意见修改
      fd.append('modification_type', 'suggestion_modified')
    }
    
    await request.post('/api/resumes', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
    uploadMode.value = 'normal' // 重置上传模式
    proxy.$alert?.('上传成功')
    await load()
  } catch (error) {
    const msg = error.response?.data?.error || error.message || '上传失败'
    proxy.$alert?.(msg)
    // 上传失败也重置上传模式
    uploadMode.value = 'normal'
  } finally {
    uploading.value = false
    // 清除倒计时
    if (countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
  }
}

async function del(id) {
  try {
    await proxy.$confirm('确定删除该简历吗？')
    await request.delete(`/api/resumes/${id}`)
    proxy.$alert?.('删除成功')
    // 立即从列表中移除
    list.value = list.value.filter(r => r.id !== id)
    // 同时刷新服务器数据
    await load()
  } catch (error) {
    if (error !== 'cancel') {
      const msg = error.response?.data?.error || '删除失败'
      proxy.$alert?.(msg)
    }
  }
}
</script>

<style scoped>
/* 拖拽上传区域样式 */
.upload-drag-area {
  border: 2px dashed #cbd5e1;
  border-radius: 16px;
  padding: 2.5rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  margin-bottom: 1rem;
}

.upload-drag-area:hover {
  border-color: #667eea;
  background: linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%);
}

.upload-drag-area.drag-over {
  border-color: #667eea;
  background: linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%);
  transform: scale(1.02);
}

.upload-drag-area.has-file {
  border-color: #10b981;
  background: linear-gradient(135deg, #f0fdf4 0%, #d1fae5 100%);
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.upload-icon {
  width: 48px;
  height: 48px;
  color: #94a3b8;
  transition: color 0.3s ease;
}

.upload-drag-area:hover .upload-icon {
  color: #667eea;
}

.upload-text {
  font-size: 1rem;
  color: #334155;
  font-weight: 500;
}

.upload-hint {
  font-size: 0.875rem;
  color: #94a3b8;
}

.upload-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
}

.file-icon {
  width: 40px;
  height: 40px;
  color: #10b981;
}

.file-name {
  font-size: 1rem;
  color: #1e293b;
  font-weight: 500;
  word-break: break-all;
  max-width: 100%;
}

.btn-text {
  background: none;
  border: none;
  color: #667eea;
  cursor: pointer;
  font-size: 0.875rem;
  padding: 0.25rem 0.5rem;
  text-decoration: underline;
  font-weight: 500;
}

.btn-text:hover {
  color: #764ba2;
}

.btn-upload {
  width: 100%;
  padding: 0.75rem;
  font-size: 1rem;
}

.upload-note {
  margin-top: 0.75rem;
  font-size: 0.875rem;
  color: #64748b;
  text-align: center;
}

.resume-list {
  overflow-x: auto;
}

.score {
  font-weight: 700;
  color: #667eea;
  font-size: 1.1rem;
}

.text-muted {
  color: #999;
  font-size: 0.9rem;
}

.btn-sm {
  padding: 4px 10px;
  font-size: 12px;
  margin-left: 6px;
}

/* 老师意见弹窗样式 */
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
  z-index: 9999;
  padding: 15px;
}

.modal-container {
  background: #fff;
  border-radius: 12px;
  width: 100%;
  max-width: 500px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  animation: modal-slide 0.3s ease-out;
  overflow: hidden;
}

@keyframes modal-slide {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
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
  font-size: 1rem;
  color: #333;
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
}

.modal-close:hover {
  color: #333;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.suggestion-content {
  padding: 16px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #475569;
  font-size: 0.95rem;
}

.reupload-hint {
  margin-top: 20px;
  padding: 16px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  border: 1px solid #fbbf24;
  border-radius: 10px;
  text-align: center;
}

.reupload-hint p {
  margin: 0 0 12px 0;
  color: #92400e;
  font-size: 0.95rem;
}

.btn-reupload {
  padding: 10px 24px;
  font-size: 0.95rem;
}

.modal-footer {
  padding: 16px 20px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 过渡动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 上传中弹窗样式 */
.uploading-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
}

.uploading-modal {
  background: #fff;
  border-radius: 16px;
  padding: 2rem 2.5rem;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 320px;
}

/* 心电图动画样式 */
.heart-rate-container {
  width: 150px;
  height: 73px;
  position: relative;
  margin: 0 auto 1.5rem;
  border-radius: 8px;
  overflow: hidden;
}

.heart-rate-svg {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 1;
}

.heart-rate-line {
  filter: drop-shadow(0 0 4px rgba(239, 68, 68, 0.5));
}

.fade-in {
  position: absolute;
  width: 100%;
  height: 100%;
  background-color: #fff;
  top: 0;
  right: 0;
  animation: heartRateIn 2.5s linear infinite;
  z-index: 2;
}

.fade-out {
  position: absolute;
  width: 120%;
  height: 100%;
  background-color: #fff;
  top: 0;
  right: -120%;
  animation: heartRateOut 2.5s linear infinite;
  z-index: 2;
}

@keyframes heartRateIn {
  0% {
    width: 100%;
  }
  50% {
    width: 0;
  }
  100% {
    width: 0;
  }
}

@keyframes heartRateOut {
  0% {
    left: -120%;
  }
  30% {
    left: -120%;
  }
  100% {
    left: 0;
  }
}

.uploading-text {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.75rem;
}

.uploading-hint {
  font-size: 0.875rem;
  color: #dc2626;
  line-height: 1.5;
}

.uploading-wait {
  font-size: 0.875rem;
  color: #64748b;
  margin-top: 0.5rem;
}

/* Transition */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
