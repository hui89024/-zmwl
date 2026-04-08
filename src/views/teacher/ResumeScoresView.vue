<template>
  <div>
    <h2 class="page-title">简历评分</h2>

    <!-- 工具栏 -->
    <div class="card toolbar">
      <div class="toolbar-left">
        <button class="btn-success" @click="exportToExcel">
          <span>📊 导出数据</span>
        </button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-cards">
      <div class="stat-card">
        <div class="stat-value">{{ stats.total }}</div>
        <div class="stat-label">学生总数</div>
      </div>
      <div class="stat-card stat-success">
        <div class="stat-value">{{ stats.uploaded }}</div>
        <div class="stat-label">已上传</div>
      </div>
      <div class="stat-card stat-warning">
        <div class="stat-value">{{ stats.pending }}</div>
        <div class="stat-label">待评分</div>
      </div>
      <div class="stat-card stat-danger">
        <div class="stat-value">{{ stats.notUploaded }}</div>
        <div class="stat-label">未上传</div>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="card filter-bar">
      <div class="filter-item">
        <label>姓名</label>
        <input class="input" v-model="filterName" placeholder="搜索姓名" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>状态</label>
        <select class="input" v-model="filterStatus" @change="handleFilterChange">
          <option value="all">全部学生</option>
          <option value="uploaded">已上传</option>
          <option value="not_uploaded">未上传</option>
          <option value="pending">待评分</option>
        </select>
      </div>
      <div class="filter-item">
        <label>排序</label>
        <select class="input" v-model="sortKey" @change="handleSortChange">
          <option value="adjusted_score">按最终得分</option>
          <option value="real_name">按姓名</option>
          <option value="created_at">按上传时间</option>
        </select>
      </div>
      <div class="filter-item">
        <label>方向</label>
        <select class="input" v-model="sortOrder" @change="handleSortChange">
          <option value="desc">降序</option>
          <option value="asc">升序</option>
        </select>
      </div>
      <button class="btn-secondary" @click="resetFilter">重置</button>
    </div>

    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">排名</th>
            <th>姓名</th>
            <th>查看简历</th>
            <th>简历评分</th>
            <th>修改状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, index) in paginatedData" :key="r.student_id" :class="{ 'not-uploaded': !r.has_resume }">
            <td class="rank-col">
              <span v-if="r.has_resume" class="rank-badge" :class="getRankClass(getResumeRank(r))">
                {{ getResumeRank(r) }}
              </span>
              <span v-else class="text-muted">-</span>
            </td>
            <td>{{ r.real_name || '-' }}</td>
            <td>
              <a v-if="r.has_resume" href="javascript:void(0)" class="link" @click="viewResume(r)">查看简历</a>
              <span v-else class="text-muted">-</span>
            </td>
            <td>
              <div class="editable-cell">
                <template v-if="r.has_resume">
                  <template v-if="editingId === r.resume_id">
                    <input
                      type="number"
                      v-model.number="editScore"
                      class="edit-input"
                      min="0"
                      max="100"
                      @blur="saveScore(r)"
                      @keyup.enter="saveScore(r)"
                      @keyup.esc="cancelEdit"
                      ref="editInputRef"
                    />
                  </template>
                  <template v-else>
                    <span v-if="r.adjusted_score !== null && r.adjusted_score !== undefined" class="final-score" :class="getScoreClass(r.adjusted_score)">
                      {{ formatScore(r.adjusted_score) }}
                    </span>
                    <span v-else class="text-muted">待评分</span>
                    <button class="btn-edit" @click="startEdit(r)">
                      {{ r.adjusted_score !== null && r.adjusted_score !== undefined ? '修改' : '评分' }}
                    </button>
                  </template>
                </template>
                <span v-else class="status-badge status-not-uploaded">未上传</span>
              </div>
            </td>
            <td>
              <!-- 修改状态标识 -->
              <template v-if="r.has_resume">
                <span v-if="r.modification_type === 'student_modified'" class="modification-badge modification-student" title="学生主动修改，需重新评价">
                  主动修改
                </span>
                <span v-else-if="r.modification_type === 'suggestion_modified'" class="modification-badge modification-suggestion" @click="showPreviousSuggestion(r)" title="点击查看原修改意见">
                  修改意见修改
                </span>
                <span v-else class="text-muted">-</span>
              </template>
              <span v-else class="text-muted">-</span>
            </td>
            <td>
              <template v-if="r.has_resume">
                <button class="btn-primary btn-sm" :class="{ 'btn-evaluated': hasValidSuggestion(r.ai_suggestion) && r.modification_type === 'active' }" @click="openEvaluateModal(r)">
                  {{ getEvaluateButtonText(r) }}
                </button>
                <button v-if="hasValidSuggestion(r.ai_suggestion)" class="btn-danger btn-sm" @click="revokeEvaluation(r)">
                  撤销评价
                </button>
              </template>
              <span v-else class="text-muted">-</span>
            </td>
          </tr>
          <tr v-if="filteredData.length === 0">
            <td colspan="7" class="empty-cell">暂无简历数据</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页栏 -->
      <div class="pagination-bar" v-if="filteredData.length > 0">
        <div class="pagination-info">
          共 {{ filteredData.length }} 条记录
          <select class="page-size-select" v-model="pageSize" @change="handlePageSizeChange">
            <option :value="10">10条/页</option>
            <option :value="20">20条/页</option>
            <option :value="50">50条/页</option>
            <option :value="100">100条/页</option>
          </select>
        </div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="currentPage === 1" @click="currentPage--">上一页</button>
          <span class="page-info">第 {{ currentPage }} / {{ totalPages }} 页</span>
          <button class="btn-page" :disabled="currentPage === totalPages" @click="currentPage++">下一页</button>
        </div>
      </div>
    </div>

    <!-- 评价弹窗 -->
    <div class="modal-overlay" v-if="showModal" @click.self="closeModal">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3>简历评价 - {{ currentResume?.real_name || '-' }}</h3>
          <button class="modal-close" @click="closeModal">&times;</button>
        </div>
        <div class="modal-body">
          <!-- 原意见提示（从意见修改过来的简历） -->
          <div v-if="currentResume?.modification_type === 'suggestion_modified' && currentResume?.previous_suggestion" class="previous-suggestion-alert">
            <div class="alert-title">原修改意见（学生根据此意见重新上传）</div>
            <div class="alert-content">{{ currentResume.previous_suggestion }}</div>
          </div>

          <div class="score-info-row">
            <div class="score-item">
              <label>简历评分：</label>
              <input
                type="number"
                v-model.number="modalScore"
                class="score-input-inline"
                min="0"
                max="100"
              />
            </div>
            <div class="score-item">
              <button class="btn-outline" @click="openResumeFromModal">
                查看简历
              </button>
            </div>
          </div>

          <!-- 是否需要修改简历 -->
          <div class="form-group checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" v-model="needModify" class="checkbox-input" />
              <span class="checkbox-text">需要修改简历</span>
            </label>
          </div>

          <!-- 修改意见（需要修改时显示） -->
          <div class="form-group" v-if="needModify">
            <label>修改意见：</label>
            <div class="textarea-wrapper">
              <textarea
                v-model="modifySuggestion"
                class="input"
                rows="4"
                placeholder="请输入对简历的具体修改意见..."
              ></textarea>
              <button
                class="btn-ai"
                @click="generateAISuggestion('modify')"
                :disabled="aiLoading"
              >
                <span v-if="aiLoading && aiType === 'modify'">生成中...</span>
                <span v-else>🤖 AI生成</span>
              </button>
            </div>
          </div>

          <!-- 评价（不需要修改时显示） -->
          <div class="form-group" v-if="!needModify">
            <label>评价：</label>
            <div class="textarea-wrapper">
              <textarea
                v-model="praiseSuggestion"
                class="input"
                rows="4"
                placeholder="请输入对简历的评价..."
              ></textarea>
              <button
                class="btn-ai"
                @click="generateAISuggestion('praise')"
                :disabled="aiLoading"
              >
                <span v-if="aiLoading && aiType === 'praise'">生成中...</span>
                <span v-else>🤖 AI生成</span>
              </button>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" @click="closeModal">取消</button>
          <button class="btn-primary" @click="saveSuggestion">保存</button>
        </div>
      </div>
    </div>

    <!-- 原意见查看弹窗 -->
    <div class="modal-overlay" v-if="showPreviousSuggestionModal" @click.self="closePreviousSuggestionModal">
      <div class="modal-content modal-sm">
        <div class="modal-header">
          <h3>原修改意见</h3>
          <button class="modal-close" @click="closePreviousSuggestionModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="suggestion-view">{{ previousSuggestionContent }}</div>
        </div>
        <div class="modal-footer">
          <button class="btn-primary" @click="closePreviousSuggestionModal">关闭</button>
        </div>
      </div>
    </div>

    <!-- 简历预览弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showResumeModal" class="pdf-modal-overlay" @click="closeResumeModal">
          <div class="pdf-modal-container" @click.stop>
            <div class="pdf-modal-header">
              <h3>简历预览 - {{ currentResume?.real_name || '-' }}</h3>
              <div class="pdf-modal-actions">
                <button v-if="resumeUrl" class="pdf-download-btn" @click="downloadResume">
                  下载文件
                </button>
                <button class="pdf-modal-close" @click="closeResumeModal">&times;</button>
              </div>
            </div>
            <div class="pdf-modal-body" @contextmenu.prevent>
              <PdfViewer v-if="resumeUrl" :url="resumeUrl" />
              <div v-else class="no-file">无法加载简历文件</div>
            </div>
            <div class="pdf-modal-footer">
              <button class="btn-primary" @click="closeResumeModal">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'
import PdfViewer from '../../components/PdfViewer.vue'

const { proxy } = getCurrentInstance()

const data = ref([])

// 筛选条件
const filterName = ref('')
const filterStatus = ref('all') // all, uploaded, not_uploaded, pending
const sortKey = ref('adjusted_score')
const sortOrder = ref('desc')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)

// 编辑状态
const editingId = ref(null)
const editScore = ref(0)
const editInputRef = ref(null)

// 评价弹窗
const showModal = ref(false)
const currentResume = ref(null)
const needModify = ref(false)
const modifySuggestion = ref('')
const praiseSuggestion = ref('')
const aiLoading = ref(false)
const aiType = ref('')
const modalScore = ref(0)

// 简历预览
const showResumeModal = ref(false)
const resumeUrl = ref('')

// 原意见弹窗
const showPreviousSuggestionModal = ref(false)
const previousSuggestionContent = ref('')

// 格式化分数
function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}

// 获取分数样式
function getScoreClass(score) {
  if (score === null || score === undefined) return ''
  if (score >= 80) return 'score-high'
  if (score >= 60) return 'score-mid'
  return 'score-low'
}

// 获取排名样式
function getRankClass(rank) {
  if (rank === 1) return 'rank-gold'
  if (rank === 2) return 'rank-silver'
  if (rank === 3) return 'rank-bronze'
  return ''
}

// 获取评价按钮文本
function getEvaluateButtonText(resume) {
  if (resume.modification_type === 'student_modified') {
    return '需重新评价'
  }
  if (resume.modification_type === 'suggestion_modified') {
    return '重新评价'
  }
  // 只有有效的教师评价才显示"已评价"
  return hasValidSuggestion(resume.ai_suggestion) ? '已评价' : '评价'
}

// 查看原意见（从列表点击"修改意见修改"）
function showPreviousSuggestion(resume) {
  previousSuggestionContent.value = resume.previous_suggestion || '无原意见'
  showPreviousSuggestionModal.value = true
}

// 关闭原意见弹窗
function closePreviousSuggestionModal() {
  showPreviousSuggestionModal.value = false
  previousSuggestionContent.value = ''
}

// 筛选后的数据（已排序）
// 统计
const stats = computed(() => {
  const total = data.value.length
  const uploaded = data.value.filter(r => r.has_resume).length
  const notUploaded = total - uploaded
  const pending = data.value.filter(r => r.has_resume && (r.adjusted_score === null || r.adjusted_score === undefined)).length
  return { total, uploaded, notUploaded, pending }
})

// 获取有简历的学生列表（用于排名计算）
const studentsWithResume = computed(() => {
  return data.value.filter(r => r.has_resume).sort((a, b) => {
    // 按分数降序排序
    const scoreA = a.adjusted_score ?? -1
    const scoreB = b.adjusted_score ?? -1
    return scoreB - scoreA
  })
})

// 获取学生在有简历学生中的排名
function getResumeRank(student) {
  if (!student.has_resume) return 0
  const index = studentsWithResume.value.findIndex(r => r.student_id === student.student_id)
  return index >= 0 ? index + 1 : 0
}

const filteredData = computed(() => {
  let result = data.value

  // 按姓名筛选
  if (filterName.value) {
    result = result.filter(r => {
      const name = ((r.real_name || '') + (r.username || '')).toLowerCase()
      return name.includes(filterName.value.toLowerCase())
    })
  }

  // 按状态筛选
  if (filterStatus.value === 'uploaded') {
    result = result.filter(r => r.has_resume)
  } else if (filterStatus.value === 'not_uploaded') {
    result = result.filter(r => !r.has_resume)
  } else if (filterStatus.value === 'pending') {
    result = result.filter(r => r.has_resume && (r.adjusted_score === null || r.adjusted_score === undefined))
  }

  // 排序
  result = [...result].sort((a, b) => {
    let valA = a[sortKey.value]
    let valB = b[sortKey.value]

    // 处理空值
    if (valA === null || valA === undefined) valA = sortOrder.value === 'asc' ? Infinity : -Infinity
    if (valB === null || valB === undefined) valB = sortOrder.value === 'asc' ? Infinity : -Infinity

    // 数值比较
    if (typeof valA === 'number' && typeof valB === 'number') {
      return sortOrder.value === 'asc' ? valA - valB : valB - valA
    }

    // 字符串比较
    valA = String(valA)
    valB = String(valB)
    return sortOrder.value === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA)
  })

  return result
})

const totalPages = computed(() => {
  return Math.ceil(filteredData.value.length / pageSize.value) || 1
})

const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return filteredData.value.slice(start, start + pageSize.value)
})

// 加载数据
async function loadData() {
  try {
    data.value = await request.get('/api/resumes/all')
  } catch (error) {
    console.error('加载数据失败:', error)
    data.value = []
  }
}

// 查看简历
async function viewResume(resume) {
  currentResume.value = resume
  try {
    const res = await request.get(`/api/resumes/${resume.resume_id}/download`)
    resumeUrl.value = res.url
    showResumeModal.value = true
  } catch (error) {
    await proxy.$alert('获取简历失败：' + (error.message || '未知错误'))
  }
}

function closeResumeModal() {
  showResumeModal.value = false
  resumeUrl.value = ''
}

function downloadResume() {
  if (!resumeUrl.value) return
  const link = document.createElement('a')
  link.href = resumeUrl.value
  link.download = currentResume.value?.file_name || '简历.pdf'
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// 开始编辑分数
function startEdit(resume) {
  editingId.value = resume.resume_id
  editScore.value = resume.adjusted_score || 0
  nextTick(() => {
    editInputRef.value?.focus()
    editInputRef.value?.select()
  })
}

// 取消编辑
function cancelEdit() {
  editingId.value = null
  editScore.value = 0
}

// 保存分数
async function saveScore(resume) {
  if (editScore.value < 0 || editScore.value > 100) {
    await proxy.$alert('评分必须在 0-100 之间')
    cancelEdit()
    return
  }

  try {
    await request.post(`/api/resumes/${resume.resume_id}/score`, {
      score: editScore.value
    })
    resume.adjusted_score = editScore.value
    editingId.value = null
  } catch (error) {
    await proxy.$alert('保存失败：' + (error.message || '未知错误'))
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

// 打开评价弹窗
function openEvaluateModal(resume) {
  currentResume.value = resume
  modalScore.value = resume.adjusted_score || resume.auto_score || 0
  // 解析已有的建议，判断是修改意见还是评价
  // 只使用有效的教师评价，忽略AI错误消息
  const suggestion = hasValidSuggestion(resume.ai_suggestion) ? resume.ai_suggestion : ''
  if (suggestion.startsWith('[需要修改]')) {
    needModify.value = true
    modifySuggestion.value = suggestion.replace('[需要修改]', '').trim()
    praiseSuggestion.value = ''
  } else {
    needModify.value = false
    praiseSuggestion.value = suggestion
    modifySuggestion.value = ''
  }
  showModal.value = true
}

// 从评价弹窗打开简历预览
async function openResumeFromModal() {
  if (!currentResume.value) return
  try {
    const res = await request.get(`/api/resumes/${currentResume.value.resume_id}/download`)
    resumeUrl.value = res.url
    showResumeModal.value = true
  } catch (error) {
    await proxy.$alert('获取简历失败：' + (error.message || '未知错误'))
  }
}

// 关闭评价弹窗
function closeModal() {
  showModal.value = false
  currentResume.value = null
  needModify.value = false
  modifySuggestion.value = ''
  praiseSuggestion.value = ''
  modalScore.value = 0
}

// AI生成评价
async function generateAISuggestion(type) {
  if (!currentResume.value) {
    await proxy.$alert('请先选择简历')
    return
  }

  // 检查是否有简历ID
  if (!currentResume.value.resume_id) {
    await proxy.$alert('该学生未上传简历，无法生成评价')
    return
  }

  aiType.value = type
  aiLoading.value = true
  try {
    const res = await request.post(`/api/resumes/${currentResume.value.resume_id}/ai-suggestion`, {
      type
    })
    const suggestion = res.suggestion || ''

    if (type === 'modify') {
      // 生成修改意见
      modifySuggestion.value = suggestion
    } else {
      // 生成评价
      praiseSuggestion.value = suggestion
    }

    await proxy.$alert('AI生成成功！')
  } catch (error) {
    console.error('AI生成失败:', error)
    await proxy.$alert('AI生成失败：' + (error.message || '未知错误'))
  } finally {
    aiLoading.value = false
    aiType.value = ''
  }
}

// 保存评价
async function saveSuggestion() {
  if (!currentResume.value) return

  // 根据选择生成最终建议
  let finalSuggestion = ''
  if (needModify.value) {
    finalSuggestion = '[需要修改] ' + modifySuggestion.value
  } else {
    finalSuggestion = praiseSuggestion.value
  }

  try {
    // 同时保存分数和评价，并清空 modification_type
    await Promise.all([
      request.post(`/api/resumes/${currentResume.value.resume_id}/score`, {
        score: modalScore.value
      }),
      request.put(`/api/resumes/${currentResume.value.resume_id}/suggestion`, {
        suggestion: finalSuggestion
      }),
      // 清空 modification_type
      request.put(`/api/resumes/${currentResume.value.resume_id}/modification-type`, {
        modification_type: 'active'
      })
    ])

    // 更新本地数据
    const localResume = data.value.find(r => r.resume_id === currentResume.value.resume_id)
    if (localResume) {
      localResume.adjusted_score = modalScore.value
      localResume.ai_suggestion = finalSuggestion
      localResume.modification_type = 'active'
    }
    await proxy.$alert('评价保存成功！')
    closeModal()
  } catch (error) {
    await proxy.$alert('保存失败：' + (error.message || '未知错误'))
  }
}

// 撤销评价
async function revokeEvaluation(resume) {
  if (!confirm('确定要撤销对该简历的评价吗？撤销后学生将看不到评价内容。')) {
    return
  }

  try {
    await request.post(`/api/resumes/${resume.resume_id}/revoke-evaluation`)

    // 更新本地数据
    const localResume = data.value.find(r => r.resume_id === resume.resume_id)
    if (localResume) {
      localResume.ai_suggestion = ''
      localResume.modification_type = 'active'
      localResume.previous_suggestion = null
    }
    await proxy.$alert('评价已撤销！')
  } catch (error) {
    await proxy.$alert('撤销失败：' + (error.message || '未知错误'))
  }
}

// 导出数据
function exportToExcel() {
  const headers = ['排名', '姓名', '用户名', '状态', '简历评分', '老师意见', '上传日期']
  const rows = filteredData.value.map((r) => [
    r.has_resume ? getResumeRank(r) : '-',
    r.real_name || '-',
    r.username || '-',
    r.has_resume ? '已上传' : '未上传',
    r.has_resume ? (r.adjusted_score !== null && r.adjusted_score !== undefined ? formatScore(r.adjusted_score) : '待评分') : '-',
    r.ai_suggestion || '-',
    r.resume_created_at ? formatDate(r.resume_created_at) : '-'
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n')

  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const timestamp = new Date().toISOString().slice(0, 10)
  link.href = URL.createObjectURL(blob)
  link.download = `简历评分_${timestamp}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

// 格式化日期
function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

// 筛选变化
function handleFilterChange() {
  currentPage.value = 1
}

function handleSortChange() {
  currentPage.value = 1
}

function handlePageSizeChange() {
  currentPage.value = 1
}

function resetFilter() {
  filterName.value = ''
  filterStatus.value = 'all'
  sortKey.value = 'adjusted_score'
  sortOrder.value = 'desc'
  currentPage.value = 1
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
/* 排名样式 */
.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 14px;
  font-weight: 700;
  font-size: 0.85rem;
  background: #e9ecef;
  color: #495057;
}

.rank-gold {
  background: linear-gradient(135deg, #ffd700 0%, #ffb700 100%);
  color: #7d5a00;
  box-shadow: 0 2px 8px rgba(255, 183, 0, 0.4);
}

.rank-silver {
  background: linear-gradient(135deg, #c0c0c0 0%, #a8a8a8 100%);
  color: #4a4a4a;
  box-shadow: 0 2px 8px rgba(168, 168, 168, 0.4);
}

.rank-bronze {
  background: linear-gradient(135deg, #cd7f32 0%, #b8722e 100%);
  color: #fff;
  box-shadow: 0 2px 8px rgba(205, 127, 50, 0.4);
}

/* 分数徽章 */
.score-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 0.9rem;
}

.score-high {
  background: #d4edda;
  color: #155724;
}

.score-mid {
  background: #fff3cd;
  color: #856404;
}

.score-low {
  background: #f8d7da;
  color: #721c24;
}

/* 修改状态标识 */
.modification-badge {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: default;
}

.modification-student {
  background: #fee2e2;
  color: #dc2626;
  border: 1px solid #fca5a5;
}

.modification-suggestion {
  background: #dbeafe;
  color: #2563eb;
  border: 1px solid #93c5fd;
  cursor: pointer;
  transition: all 0.2s;
}

.modification-suggestion:hover {
  background: #bfdbfe;
  text-decoration: underline;
}

.text-muted {
  color: #999;
  font-size: 0.85rem;
}

/* 原意见提示区域 */
.previous-suggestion-alert {
  margin-bottom: 16px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  border: 1px solid #fbbf24;
  border-radius: 8px;
}

.alert-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: #92400e;
  margin-bottom: 8px;
}

.alert-content {
  font-size: 0.9rem;
  color: #78350f;
  line-height: 1.6;
  white-space: pre-wrap;
  word-wrap: break-word;
}

/* 原意见查看弹窗 */
.suggestion-view {
  padding: 16px;
  background: #f8f9fa;
  border-radius: 8px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #333;
  font-size: 0.95rem;
}

.modal-sm {
  max-width: 500px;
}

/* 最终得分 */
.final-score {
  font-weight: 600;
  font-size: 1rem;
}

/* 可编辑单元格 */
.editable-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.edit-input {
  width: 70px;
  padding: 4px 8px;
  border: 1px solid #009688;
  border-radius: 4px;
  font-size: 14px;
  text-align: center;
}

.edit-input:focus {
  outline: none;
  border-color: #1e9fff;
  box-shadow: 0 0 0 2px rgba(0, 150, 136, 0.2);
}

.btn-edit {
  padding: 2px 10px;
  font-size: 12px;
  color: #009688;
  background: transparent;
  border: 1px solid #009688;
  border-radius: 4px;
  cursor: pointer;
  opacity: 0;
  transition: all 0.2s;
}

.data-table tbody tr:hover .btn-edit {
  opacity: 1;
}

.btn-edit:hover {
  background: #009688;
  color: #fff;
}

/* 链接样式 */
.link {
  color: #1e9fff;
  text-decoration: none;
}

.link:hover {
  text-decoration: underline;
}

/* 按钮样式 */
.btn-sm {
  padding: 4px 12px;
  font-size: 12px;
}

.btn-danger {
  background: linear-gradient(135deg, #ff4d4f 0%, #f5222d 100%);
  color: #fff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  margin-left: 8px;
}

.btn-danger:hover {
  background: linear-gradient(135deg, #f5222d 0%, #cf1322 100%);
  box-shadow: 0 2px 8px rgba(245, 34, 45, 0.4);
}

/* 已评价按钮样式 */
.btn-evaluated {
  background: linear-gradient(135deg, #52c41a 0%, #389e0d 100%) !important;
  border-color: #52c41a !important;
}

.btn-evaluated:hover {
  background: linear-gradient(135deg, #389e0d 0%, #237804 100%) !important;
  border-color: #237804 !important;
}

/* 弹窗样式 */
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
  z-index: 1000;
}

.modal-content {
  background: #fff;
  border-radius: 8px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-lg {
  max-width: 600px;
}

.modal-xl {
  max-width: 900px;
  max-height: 95vh;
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
  font-size: 1.1rem;
  color: #333;
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  line-height: 1;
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
  padding: 16px 20px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 分数信息行 */
.score-info-row {
  display: flex;
  gap: 30px;
  margin-bottom: 20px;
  padding: 12px 16px;
  background: #f8f9fa;
  border-radius: 6px;
}

.score-item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.score-item label {
  color: #666;
  font-size: 0.9rem;
}

.score-input-inline {
  width: 80px;
  padding: 6px 10px;
  border: 1.5px solid #667eea;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: 600;
  text-align: center;
  color: #333;
  background: #fff;
}

.score-input-inline:focus {
  outline: none;
  border-color: #764ba2;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.2);
}

.score-hint-inline {
  font-size: 0.8rem;
  color: #999;
}

.btn-outline {
  padding: 6px 14px;
  font-size: 13px;
  color: #667eea;
  background: transparent;
  border: 1.5px solid #667eea;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-outline:hover {
  background: #667eea;
  color: #fff;
}

/* 复选框样式 */
.checkbox-group {
  margin-bottom: 20px;
}

.checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  user-select: none;
}

.checkbox-input {
  width: 18px;
  height: 18px;
  margin-right: 10px;
  cursor: pointer;
  accent-color: #667eea;
}

.checkbox-text {
  font-size: 0.95rem;
  color: #333;
  font-weight: 500;
}

/* 表单组 */
.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: #333;
  font-weight: 500;
}

.textarea-wrapper {
  position: relative;
}

.textarea-wrapper textarea {
  width: 100%;
  resize: vertical;
  min-height: 100px;
  font-family: inherit;
}

.btn-ai {
  position: absolute;
  right: 10px;
  bottom: 10px;
  padding: 6px 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-ai:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);
}

.btn-ai:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* PDF弹窗样式 - 复用Layout中的样式 */
.pdf-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
}

.pdf-modal-container {
  background: #fff;
  border-radius: 12px;
  width: 95%;
  max-width: 900px;
  max-height: 95vh;
  display: flex;
  flex-direction: column;
  animation: pdf-modal-slide 0.3s ease-out;
  overflow: hidden;
}

@keyframes pdf-modal-slide {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.pdf-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid #e6e6e6;
  flex-shrink: 0;
}

.pdf-modal-header h3 {
  margin: 0;
  font-size: 1rem;
  color: #333;
}

.pdf-modal-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.pdf-download-btn {
  padding: 6px 14px;
  font-size: 13px;
  color: #fff;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.pdf-download-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.pdf-modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  line-height: 1;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: all 0.2s;
}

.pdf-modal-close:hover {
  background: #f5f5f5;
  color: #333;
}

.pdf-modal-body {
  flex: 1;
  overflow-y: auto;
  display: flex;
  min-height: 0;
  padding: 1rem;
}

.pdf-modal-body > :deep(.pdf-viewer-container) {
  flex: 1;
  border-radius: 8px;
  border: none;
  overflow: auto;
}

.pdf-modal-footer {
  padding: 12px 20px;
  border-top: 1px solid #e6e6e6;
  display: flex;
  justify-content: flex-end;
  flex-shrink: 0;
}

.no-file {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  color: #999;
  font-size: 14px;
}

/* 统计卡片 */
.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.stat-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  color: #fff;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-card.stat-success {
  background: linear-gradient(135deg, #52c41a 0%, #389e0d 100%);
  box-shadow: 0 4px 15px rgba(82, 196, 26, 0.3);
}

.stat-card.stat-warning {
  background: linear-gradient(135deg, #faad14 0%, #d48806 100%);
  box-shadow: 0 4px 15px rgba(250, 173, 20, 0.3);
}

.stat-card.stat-danger {
  background: linear-gradient(135deg, #ff4d4f 0%, #cf1322 100%);
  box-shadow: 0 4px 15px rgba(255, 77, 79, 0.3);
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 0.9rem;
  opacity: 0.9;
}

/* 状态徽章 */
.status-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 0.85rem;
  font-weight: 500;
}

.status-not-uploaded {
  background: #ffeff0;
  color: #cf1322;
  border: 1px solid #ffa39e;
}

/* 未上传行样式 */
tr.not-uploaded {
  background: #fafafa;
}

tr.not-uploaded:hover {
  background: #f5f5f5;
}

/* 弹窗动画 */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: repeat(2, 1fr);
  }

  .pdf-modal-container {
    width: 98%;
    max-height: 90vh;
  }

  .pdf-modal-header {
    padding: 12px 16px;
  }

  .pdf-modal-body {
    min-height: 50vh;
  }

  .score-info-row {
    flex-direction: column;
    gap: 12px;
  }
}
@media (max-width: 768px) {
  .pdf-modal-container {
    width: 98%;
    max-height: 90vh;
  }

  .pdf-modal-header {
    padding: 12px 16px;
  }

  .pdf-modal-body {
    min-height: 50vh;
  }

  .score-info-row {
    flex-direction: column;
    gap: 12px;
  }
}
</style>
