<template>
  <div>
    <h2 class="page-title">面试评分</h2>

    <!-- 签到二维码展示（如果启用） -->
    <div class="card qr-card" v-if="qrEnabled && qrDataUrl">
      <div class="qr-content">
        <div class="qr-label">扫码签到</div>
        <img :src="qrDataUrl" alt="签到二维码" class="qr-image" />
        <div class="qr-hint">学生扫码即可签到</div>
      </div>
    </div>

    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th>学生</th>
            <th>投递岗位</th>
            <th>简历得分</th>
            <th>面试时间</th>
            <th>面试地点</th>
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
            <td>{{ formatDateTime(s.interview_time) || '-' }}</td>
            <td>{{ s.interview_location || '-' }}</td>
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
            <td colspan="8" class="empty-cell">暂无符合条件的学生</td>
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
                      <span class="info-label">简历得分：</span>
                      <span class="info-value score-highlight">{{ formatScore(selected.resume_score) }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">面试时间：</span>
                      <span class="info-value">{{ formatDateTime(selected.interview_time) || '-' }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">面试地点：</span>
                      <span class="info-value">{{ selected.interview_location || '-' }}</span>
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
                    <div class="info-row requirements-row" v-if="selected.job_requirements">
                      <span class="info-label">岗位要求：</span>
                      <span class="info-value requirements-text">{{ selected.job_requirements }}</span>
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
                    <input class="input" type="number" v-model.number="form.expression_score" min="0" max="20" @input="limitScore('expression_score', 20)" />
                  </label>
                  <label class="form-item">
                    <span>专业知识 (最高30分)</span>
                    <input class="input" type="number" v-model.number="form.knowledge_score" min="0" max="30" @input="limitScore('knowledge_score', 30)" />
                  </label>
                  <label class="form-item">
                    <span>应变能力 (最高30分)</span>
                    <input class="input" type="number" v-model.number="form.adaptability_score" min="0" max="30" @input="limitScore('adaptability_score', 30)" />
                  </label>
                  <label class="form-item">
                    <span>职业素养 (最高20分)</span>
                    <input class="input" type="number" v-model.number="form.professionalism_score" min="0" max="20" @input="limitScore('professionalism_score', 20)" />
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

// 格式化日期时间
function formatDateTime(dt) {
  if (!dt) return ''
  const d = new Date(dt)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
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

// 二维码相关
const qrEnabled = ref(false)
const qrDataUrl = ref('')

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

// 当前用户角色
const currentRole = ref(localStorage.getItem('role'))

// 是否有打分（用于判断是否可以生成AI评语）
const hasScores = computed(() => {
  return form.value.expression_score > 0 ||
         form.value.knowledge_score > 0 ||
         form.value.adaptability_score > 0 ||
         form.value.professionalism_score > 0
})

onMounted(() => {
  load()
  loadQRStatus()
})

// 加载签到二维码状态
async function loadQRStatus() {
  try {
    const res = await request.get('/api/signin/status')
    if (res.enabled) {
      qrEnabled.value = true
      // 获取二维码
      const qrRes = await request.get('/api/signin/qr')
      qrDataUrl.value = qrRes.qr_url || ''
    } else {
      qrEnabled.value = false
      qrDataUrl.value = ''
    }
  } catch (error) {
    console.error('获取签到状态失败:', error)
  }
}

async function load() {
  // 教师/面试官角色使用分配接口，管理员使用原接口（显示所有已通过学生）
  if (currentRole.value === 'teacher' || currentRole.value === 'interviewer') {
    // 教师/面试官：只看到分配给自己的学生
    students.value = await request.get('/api/interviews/my-allocations')
  } else {
    // 管理员：显示所有已通过复核的学生（使用原有接口）
    students.value = await request.get('/api/interviews/eligible-students')
  }
}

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

// 限制分数输入上限
function limitScore(field, max) {
  if (form.value[field] > max) {
    form.value[field] = max
  }
  if (form.value[field] < 0) {
    form.value[field] = 0
  }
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
    await proxy.$alert('打分完成')

    // 刷新列表
    load()
  } catch (error) {
    const msg = error.response?.data?.message || error.message || '提交失败'
    await proxy.$alert(msg)
  } finally {
    submitting.value = false
  }
}

async function generateAiComment() {
  if (!hasScores.value) {
    await proxy.$alert('请先输入各项分数')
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
    await proxy.$alert(msg)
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

async function viewResume(student) {
  resumeStudent.value = student
  // 解码文件名用于显示
  if (resumeStudent.value.resume_file_name) {
    resumeStudent.value.resume_file_name = decodeFileName(resumeStudent.value.resume_file_name)
  }
  
  // 动态获取新的预签名 URL（避免过期问题）
  resumeUrl.value = ''
  if (student.resume_id) {
    try {
      const res = await request.get(`/api/resumes/${student.resume_id}/download`)
      resumeUrl.value = res.url
      if (res.file_name) {
        resumeStudent.value.resume_file_name = res.file_name
      }
    } catch (err) {
      console.error('获取简历 URL 失败:', err)
      resumeUrl.value = ''
    }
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
/* InterviewView 特有样式 */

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

/* 状态文字 */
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

/* 待评分按钮 */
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

/* AI 点评按钮 */
.btn-ai-comment {
  padding: 5px 12px;
  font-size: 12px;
  color: #fff;
  background: #5fb878;
  border: 1px solid #5fb878;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-ai-comment:hover:not(:disabled) {
  opacity: 0.8;
}

.btn-ai-comment:disabled {
  opacity: 0.5;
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
  margin-bottom: 16px;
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
  border: 1px solid #1e9fff;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-download:hover {
  opacity: 0.8;
}

/* 签到二维码 */
.qr-card {
  margin-bottom: 1rem;
  padding: 1rem;
  display: flex;
  justify-content: center;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
}

.qr-content {
  text-align: center;
}

.qr-label {
  font-size: 0.875rem;
  color: #0891b2;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.qr-image {
  width: 120px;
  height: 120px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.qr-hint {
  font-size: 0.75rem;
  color: #666;
  margin-top: 0.5rem;
}

/* PDF 查看器 */
.pdf-viewer-wrapper {
  width: 100%;
  height: 500px;
  border: 1px solid #e6e6e6;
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

.no-file .file-path {
  font-size: 12px;
  color: #666;
  word-break: break-all;
  max-width: 100%;
  margin-top: 8px;
  padding: 8px;
  background: #f5f5f5;
  border-radius: 2px;
}

/* 打分弹窗样式 */
.score-modal {
  max-width: 700px;
}

/* 信息区域 */
.info-section {
  display: flex;
  flex-direction: column;
  gap: 15px;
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

.requirements-row {
  align-items: flex-start;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e6e6e6;
}

.requirements-text {
  flex: 1;
  color: #666;
  font-size: 12px;
  line-height: 1.5;
  background: #f5f5f5;
  padding: 8px;
  border-radius: 4px;
  max-height: 80px;
  overflow-y: auto;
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
  font-weight: 600;
}

/* 评分表单区域 */
.score-form {
  border-top: 1px solid #e6e6e6;
  padding-top: 20px;
}

.score-form h4 {
  margin: 0 0 16px 0;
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
  gap: 5px;
}

.score-form .form-item span {
  font-size: 13px;
  color: #666;
}

.score-form .form-item.full {
  grid-column: 1 / -1;
  margin-top: 10px;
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

/* 响应式布局 */
@media (max-width: 600px) {
  .info-section {
    grid-template-columns: 1fr;
  }

  .score-form .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
