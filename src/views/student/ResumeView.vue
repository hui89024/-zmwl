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
      <div class="upload-note">最终评分以模拟面试以后为准</div>
    </div>

    <!-- 上传中弹窗 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="uploading" class="uploading-overlay">
          <div class="uploading-modal">
            <div class="uploading-spinner"></div>
            <div class="uploading-text">简历上传中</div>
            <div class="uploading-hint">时间有点长请勿刷新或退出当前页面，否则会上传失败！！！</div>
          </div>
        </div>
      </Transition>
    </Teleport>
    <div class="card resume-list" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>文件名</th><th>AI评分</th><th>最终评分</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="r in list" :key="r.id">
            <td>{{ decodeFileName(r.file_name) }}</td>
            <td><span class="score">{{ r.auto_score }}</span></td>
            <td><span class="score">{{ r.adjusted_score }}</span></td>
            <td><span class="badge" :class="r.status === 'active' ? 'badge-success' : 'badge-info'">{{ r.status }}</span></td>
            <td><button class="btn-danger" @click="del(r.id)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const list = ref([])
const file = ref(null)
const fileInput = ref(null)
const isDragOver = ref(false)
const uploading = ref(false)

onMounted(() => load())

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
  fileInput.value?.click()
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
  file.value = e.target.files[0]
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

async function upload() {
  if (!file.value) return
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('file', file.value)
    await request.post('/api/resumes', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    file.value = null
    if (fileInput.value) fileInput.value.value = ''
    proxy.$alert?.('上传成功')
    await load()
  } catch (error) {
    const msg = error.response?.data?.error || error.message || '上传失败'
    proxy.$alert?.(msg)
  } finally {
    uploading.value = false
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }

/* 拖拽上传区域样式 */
.upload-drag-area {
  border: 2px dashed #cbd5e1;
  border-radius: 12px;
  padding: 2.5rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: #f8fafc;
  margin-bottom: 1rem;
}

.upload-drag-area:hover {
  border-color: #3b82f6;
  background: #eff6ff;
}

.upload-drag-area.drag-over {
  border-color: #3b82f6;
  background: #dbeafe;
  transform: scale(1.02);
}

.upload-drag-area.has-file {
  border-color: #10b981;
  background: #f0fdf4;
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
  color: #3b82f6;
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
  color: #3b82f6;
  cursor: pointer;
  font-size: 0.875rem;
  padding: 0.25rem 0.5rem;
  text-decoration: underline;
}

.btn-text:hover {
  color: #2563eb;
}

.btn-upload {
  width: 100%;
  padding: 0.75rem;
  font-size: 1rem;
}

.btn-upload:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.upload-note {
  margin-top: 0.75rem;
  font-size: 0.875rem;
  color: #64748b;
  text-align: center;
}

.resume-list { overflow-x: auto; }
.score { font-weight: 700; color: rgb(16, 137, 211); font-size: 1.1rem; }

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
  border-radius: 12px;
  padding: 2rem 2.5rem;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  max-width: 320px;
}

.uploading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e2e8f0;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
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
