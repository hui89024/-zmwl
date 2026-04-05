<template>
  <div>
    <h2 class="page-title">面试评分</h2>
    <div class="card">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th>学生</th>
            <th>投递岗位</th>
            <th>简历得分</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(s, index) in students" :key="s.application_id">
            <td class="rank-col">{{ index + 1 }}</td>
            <td>{{ s.real_name || s.username }}</td>
            <td>
              <div class="job-info-cell">
                <div class="job-title">{{ s.job_title }}</div>
                <div class="job-company">{{ s.job_company }}</div>
              </div>
            </td>
            <td>
              <span class="score-badge">{{ formatScore(s.resume_score) }}</span>
            </td>
            <td>
              <span class="status-badge" :class="s.interview_count > 0 ? 'status-scored' : 'status-pending'">
                {{ s.interview_count > 0 ? '已评分' : '待评分' }}
              </span>
            </td>
            <td class="actions">
              <button class="btn-secondary btn-xs" @click="viewResume(s)">查看简历</button>
              <button v-if="!s.interview_count || s.interview_count == 0" class="btn-pending btn-xs" @click="selectStudent(s)">打分</button>
              <span v-else class="status-text-scored">已评分</span>
            </td>
          </tr>
          <tr v-if="students.length === 0">
            <td colspan="6" class="empty-cell">暂无符合条件的学生</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 简历查看弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showResumeModal" class="modal-overlay" @click="showResumeModal = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>查看简历 - {{ resumeStudent?.real_name }}</h3>
              <button class="modal-close" @click="showResumeModal = false">&times;</button>
            </div>
            <div class="modal-body" v-if="resumeStudent">
              <div class="file-info">
                <span class="file-name">{{ resumeStudent.resume_file_name || '未命名' }}</span>
                <button v-if="resumeUrl" class="btn-download" @click="downloadResume">下载文件</button>
              </div>
              <div class="pdf-viewer-wrapper">
                <PdfViewer v-if="resumeUrl" :url="resumeUrl" />
                <div v-else class="no-file">
                  <p>无法加载简历文件</p>
                  <p class="file-path" v-if="resumeStudent?.resume_file_path">路径: {{ resumeStudent.resume_file_path }}</p>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" @click="showResumeModal = false">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 打分弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showScoreModal" class="modal-overlay" @click="closeScoreModal">
          <div class="modal-container score-modal" @click.stop>
            <div class="modal-header">
              <h3>面试评分 - {{ selected?.real_name || selected?.username }}</h3>
              <button class="modal-close" @click="closeScoreModal">&times;</button>
            </div>
            <div class="modal-body" v-if="selected">
              <!-- 学生信息和岗位信息 -->
              <div class="info-section">
                <div class="info-block student-info">
                  <h4>学生信息</h4>
                  <div class="info-content">
                    <div class="info-row">
                      <span class="info-label">姓名：</span>
                      <span class="info-value">{{ selected.real_name || selected.username }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">毕业学校：</span>
                      <span class="info-value">{{ selected.school || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">专业：</span>
                      <span class="info-value">{{ selected.major || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">擅长技能：</span>
                      <span class="info-value">{{ selected.skills || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">手机号码：</span>
                      <span class="info-value">{{ selected.phone || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">邮箱：</span>
                      <span class="info-value">{{ selected.email || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">简历得分：</span>
                      <span class="info-value score-highlight">{{ formatScore(selected.resume_score) }}</span>
                    </div>
                  </div>
                </div>
                <div class="info-block job-info" v-if="selected.job_id">
                  <h4>投递岗位</h4>
                  <div class="info-content">
                    <div class="info-row">
                      <span class="info-label">岗位名称：</span>
                      <span class="info-value">{{ selected.job_title }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">公司名称：</span>
                      <span class="info-value">{{ selected.job_company }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">岗位类别：</span>
                      <span class="info-value">{{ selected.job_category || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">工作地点：</span>
                      <span class="info-value">{{ selected.job_location || '-' }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 打分表单 -->
              <div class="score-form">
                <h4>评分项</h4>
                <div class="form-grid">
                  <label class="form-item">
                    <span>表达能力 (最高20分)</span>
                    <input class="input" type="number" v-model.number="form.expression_score" min="0" max="20" />
                  </label>
                  <label class="form-item">
                    <span>专业知识 (最高30分)</span>
                    <input class="input" type="number" v-model.number="form.knowledge_score" min="0" max="30" />
                  </label>
                  <label class="form-item">
                    <span>应变能力 (最高30分)</span>
                    <input class="input" type="number" v-model.number="form.adaptability_score" min="0" max="30" />
                  </label>
                  <label class="form-item">
                    <span>职业素养 (最高20分)</span>
                    <input class="input" type="number" v-model.number="form.professionalism_score" min="0" max="20" />
                  </label>
                </div>
                <label class="form-item full">
                  <div class="comment-header">
                    <span>评语</span>
                    <button
                      class="btn-ai-comment"
                      @click="generateAiComment"
                      :disabled="generatingComment || !hasScores"
                    >
                      <span v-if="generatingComment">AI生成中...</span>
                      <span v-else>AI点评</span>
                    </button>
                  </div>
                  <textarea class="input" v-model="form.comment" rows="3" placeholder="点击AI点评按钮生成评语，或手动输入"></textarea>
                </label>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="submit" :disabled="submitting">
                <span v-if="submitting">提交中...</span>
                <span v-else>提交</span>
              </button>
              <button class="btn-secondary" @click="closeScoreModal" :disabled="submitting">取消</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, computed } from 'vue'
import request from '../../utils/request.js'
import PdfViewer from '../../components/PdfViewer.vue'

const { proxy } = getCurrentInstance()

// 格式化分数，保留两位小数
function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}

const students = ref([])
const selected = ref(null)
const submitting = ref(false)
const generatingComment = ref(false)
const form = ref({ expression_score: 0, knowledge_score: 0, adaptability_score: 0, professionalism_score: 0, comment: '' })

// 简历弹窗相关
const showResumeModal = ref(false)
const resumeStudent = ref(null)
const resumeUrl = ref('')

// 打分弹窗相关
const showScoreModal = ref(false)

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

// 是否有打分（用于判断是否可以生成AI评语）
const hasScores = computed(() => {
  return form.value.expression_score > 0 ||
         form.value.knowledge_score > 0 ||
         form.value.adaptability_score > 0 ||
         form.value.professionalism_score > 0
})

onMounted(() => load())
async function load() { students.value = await request.get('/api/interviews/eligible-students') }

function selectStudent(s) {
  selected.value = s
  form.value = { expression_score: 0, knowledge_score: 0, adaptability_score: 0, professionalism_score: 0, comment: '' }
  showScoreModal.value = true
}

function closeScoreModal() {
  if (submitting.value) return
  showScoreModal.value = false
  selected.value = null
}

async function submit() {
  submitting.value = true
  try {
    // 提交评分数据
    await request.post('/api/interviews', {
      student_id: selected.value.id,
      job_id: selected.value.job_id,
      ...form.value
    })

    // 立即关闭弹窗，显示成功提示
    showScoreModal.value = false
    selected.value = null

    // 提示打分完成
    if (proxy.$alert) {
      proxy.$alert('打分完成')
    } else {
      alert('打分完成')
    }

    // 刷新列表
    load()
  } catch (error) {
    const msg = error.response?.data?.message || error.message || '提交失败'
    if (proxy.$alert) {
      await proxy.$alert(msg)
    } else {
      alert(msg)
    }
  } finally {
    submitting.value = false
  }
}

async function generateAiComment() {
  if (!hasScores.value) {
    if (proxy.$alert) {
      await proxy.$alert('请先输入各项分数')
    } else {
      alert('请先输入各项分数')
    }
    return
  }
  generatingComment.value = true
  try {
    const res = await request.post('/api/interviews/ai-comment', {
      expression_score: form.value.expression_score,
      knowledge_score: form.value.knowledge_score,
      adaptability_score: form.value.adaptability_score,
      professionalism_score: form.value.professionalism_score
    })
    form.value.comment = res.comment
  } catch (error) {
    const msg = error.response?.data?.message || error.message || 'AI评语生成失败'
    if (proxy.$alert) {
      await proxy.$alert(msg)
    } else {
      alert(msg)
    }
  } finally {
    generatingComment.value = false
  }
}

// 解码文件名，处理URL编码
function decodeFileName(fileName) {
  if (!fileName) return '未命名'
  try {
    return decodeURIComponent(fileName)
  } catch {
    return fileName
  }
}

function viewResume(student) {
  resumeStudent.value = student
  // 解码文件名用于显示
  if (resumeStudent.value.resume_file_name) {
    resumeStudent.value.resume_file_name = decodeFileName(resumeStudent.value.resume_file_name)
  }
  // 处理简历文件 URL
  let filePath = student.resume_file_path || ''

  if (filePath.startsWith('http')) {
    // 对象存储 URL，直接使用
    resumeUrl.value = filePath
  } else {
    // 本地存储路径处理
    let relativePath = ''
    if (filePath.includes('uploads/')) {
      const match = filePath.match(/uploads\/.+/)
      if (match) {
        relativePath = '/' + match[0]
      }
    }
    resumeUrl.value = relativePath ? `${API_BASE_URL}${relativePath}` : ''
  }
  showResumeModal.value = true
}

function downloadResume() {
  if (!resumeUrl.value) return
  const link = document.createElement('a')
  link.href = resumeUrl.value
  link.download = resumeStudent.value?.resume_file_name || '简历.pdf'
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
</script>

<style scoped>
.page-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 15px; }

/* 卡片容器 */
.card {
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  background: #fff;
  overflow: hidden;
}

/* layui-table 风格表格样式 */
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  color: #333;
  background-color: #fff;
}

.data-table thead {
  background-color: #f2f2f2;
}

.data-table th {
  padding: 9px 15px;
  text-align: left;
  font-weight: 600;
  border: 1px solid #e6e6e6;
  color: #333;
  white-space: nowrap;
}

.data-table td {
  padding: 9px 15px;
  border: 1px solid #e6e6e6;
  line-height: 20px;
}

.data-table tbody tr:hover {
  background-color: #f2f2f2;
}

/* 序号列 */
.rank-col {
  width: 50px;
  text-align: center;
}

/* 分数徽章 */
.score-badge {
  display: inline-block;
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 2px;
  background: #e8f5e9;
  color: #2e7d32;
  border: 1px solid #a5d6a7;
  min-width: 40px;
  text-align: center;
}

/* 状态徽章 */
.status-badge {
  display: inline-block;
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 2px;
}

.status-scored {
  background: #e8f5e9;
  color: #2e7d32;
  border: 1px solid #a5d6a7;
}

.status-pending {
  background: #fff3e0;
  color: #ef6c00;
  border: 1px solid #ffcc80;
}

.status-text {
  color: #999;
  font-size: 12px;
}

.status-text-scored {
  color: #2e7d32;
  font-size: 12px;
  font-weight: 500;
}

/* 岗位信息单元格 */
.job-info-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.job-title {
  font-weight: 500;
  color: #333;
}

.job-company {
  font-size: 12px;
  color: #666;
}

/* 待评分按钮 - 淡红色 */
.btn-pending {
  padding: 0 8px;
  height: 24px;
  line-height: 24px;
  font-size: 12px;
  color: #fff;
  background: #ff8a80;
  border: 1px solid #ff8a80;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-pending:hover {
  opacity: 0.8;
}

/* 操作按钮 */
.actions {
  white-space: nowrap;
}

.actions button {
  margin-right: 5px;
}

.actions button:last-child {
  margin-right: 0;
}

/* 按钮样式 - layui风格 */
.btn-secondary {
  padding: 0 15px;
  height: 32px;
  line-height: 32px;
  font-size: 13px;
  color: #555;
  background: #fff;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.1s;
}

.btn-secondary:hover {
  border-color: #009688;
  color: #009688;
}

.btn-primary {
  padding: 0 15px;
  height: 32px;
  line-height: 32px;
  font-size: 13px;
  color: #fff;
  background: #1e9fff;
  border: 1px solid #1e9fff;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-primary:hover {
  opacity: 0.8;
}

.btn-xs {
  padding: 0 8px;
  height: 24px;
  line-height: 24px;
  font-size: 12px;
}

/* 空数据 */
.empty-cell {
  text-align: center;
  color: #999;
  padding: 40px 15px;
}

/* AI 点评按钮 */
.btn-ai-comment {
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 500;
  color: #fff;
  background: #009688;
  border: none;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.btn-ai-comment:hover:not(:disabled) {
  opacity: 0.8;
}

.btn-ai-comment:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 弹窗样式 - layui风格 */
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
  border-radius: 2px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-width: 800px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  animation: modal-slide-in 0.2s ease-out;
}

@keyframes modal-slide-in {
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
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
  border-bottom: 1px solid #f0f0f0;
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.modal-close {
  background: none;
  border: none;
  font-size: 20px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.1s;
}

.modal-close:hover {
  color: #333;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px solid #f0f0f0;
  flex-shrink: 0;
}

/* 文件信息栏 */
.file-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding: 10px 15px;
  background: #f8f8f8;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
}

.file-name {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}

.btn-download {
  padding: 5px 15px;
  font-size: 13px;
  color: #fff;
  background: #1e9fff;
  border: none;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-download:hover {
  opacity: 0.8;
}

/* PDF 查看器 */
.pdf-viewer-wrapper {
  width: 100%;
  height: 500px;
  border-radius: 2px;
  overflow: hidden;
}

.no-file {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #999;
  font-size: 14px;
  text-align: center;
  padding: 20px;
}

.no-file p {
  margin: 5px 0;
}

.no-file .file-path {
  font-size: 12px;
  color: #666;
  word-break: break-all;
  max-width: 100%;
}

/* 打分弹窗样式 */
.score-modal {
  max-width: 700px;
}

.score-modal .modal-body {
  padding: 20px;
}

/* 信息区域 */
.info-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 20px;
}

.info-block {
  background: #f8f8f8;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  padding: 15px;
}

.info-block h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #e6e6e6;
  padding-bottom: 8px;
}

.info-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-row {
  display: flex;
  align-items: center;
  font-size: 13px;
}

.info-label {
  color: #666;
  min-width: 70px;
}

.info-value {
  color: #333;
  font-weight: 500;
}

.score-highlight {
  color: #009688;
  font-weight: 700;
  font-size: 14px;
}

/* 评分表单区域 */
.score-form {
  border-top: 1px solid #e6e6e6;
  padding-top: 20px;
}

.score-form h4 {
  margin: 0 0 15px 0;
  font-size: 14px;
  font-weight: 600;
  color: #333;
}

.score-form .form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
  margin-bottom: 15px;
}

.score-form .form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.score-form .form-item span {
  font-size: 13px;
  color: #555;
  font-weight: 500;
}

.score-form .form-item.full {
  grid-column: 1 / -1;
  margin-top: 10px;
}

.score-form .input {
  padding: 8px 10px;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  font-size: 13px;
  transition: border-color 0.2s;
}

.score-form .input:focus {
  outline: none;
  border-color: #009688;
}

.score-form textarea.input {
  resize: vertical;
  min-height: 80px;
}

/* 响应式布局 */
@media (max-width: 600px) {
  .info-section {
    grid-template-columns: 1fr;
  }

  .score-form .form-grid {
    grid-template-columns: 1fr;
  }
}

/* Transition animations */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
