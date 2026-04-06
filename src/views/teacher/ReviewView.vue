<template>
  <div>
    <h2 class="page-title">投递复核</h2>

    <!-- 筛选和工具栏 -->
    <div class="card toolbar">
      <div class="filter-row">
        <div class="filter-group">
          <span class="filter-label">搜索学生</span>
          <input
            v-model="filters.studentName"
            type="text"
            class="input"
            placeholder="输入姓名"
            @input="applyFilters"
          />
        </div>
        <div class="filter-group">
          <span class="filter-label">搜索岗位</span>
          <input
            v-model="filters.jobTitle"
            type="text"
            class="input"
            placeholder="输入岗位名称"
            @input="applyFilters"
          />
        </div>
        <div class="filter-group">
          <span class="filter-label">搜索公司</span>
          <input
            v-model="filters.company"
            type="text"
            class="input"
            placeholder="输入公司名称"
            @input="applyFilters"
          />
        </div>
        <div class="filter-group">
          <span class="filter-label">匹配度范围</span>
          <div class="range-inputs">
            <input
              v-model.number="filters.minScore"
              type="number"
              class="input"
              placeholder="最低"
              min="0"
              max="100"
              @input="applyFilters"
            />
            <span class="range-separator">~</span>
            <input
              v-model.number="filters.maxScore"
              type="number"
              class="input"
              placeholder="最高"
              min="0"
              max="100"
              @input="applyFilters"
            />
          </div>
        </div>
        <div class="filter-group">
          <span class="filter-label">审核状态</span>
          <select v-model="filters.status" class="input" @change="applyFilters">
            <option value="all">全部</option>
            <option value="待审核">待审核</option>
            <option value="建议通过">建议通过</option>
            <option value="建议不通过">建议不通过</option>
          </select>
        </div>
        <button class="btn-secondary" @click="resetFilters">重置筛选</button>
      </div>
      <div class="toolbar-actions">
        <span class="result-count">共 {{ filteredList.length }} 条记录</span>
        <button class="btn-secondary" @click="exportToExcel">
          <span class="export-icon">📊</span> 导出Excel
        </button>
        <div class="batch-actions" v-if="selectedIds.length > 0">
          <span class="selected-count">已选 {{ selectedIds.length }} 项</span>
          <button class="btn-success" @click="batchReview('pass')">批量通过</button>
          <button class="btn-danger" @click="batchReview('reject')">批量拒绝</button>
        </div>
      </div>
    </div>

    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="checkbox-col">
              <input
                type="checkbox"
                :checked="isAllSelected"
                @change="toggleSelectAll"
              />
            </th>
            <th class="rank-col">序号</th>
            <th @click="toggleSort('student_name')" class="sortable">
              学生
              <span class="sort-icon" :class="getSortClass('student_name')">
                {{ getSortIcon('student_name') }}
              </span>
            </th>
            <th @click="toggleSort('job_title')" class="sortable">
              岗位
              <span class="sort-icon" :class="getSortClass('job_title')">
                {{ getSortIcon('job_title') }}
              </span>
            </th>
            <th @click="toggleSort('job_company')" class="sortable">
              公司
              <span class="sort-icon" :class="getSortClass('job_company')">
                {{ getSortIcon('job_company') }}
              </span>
            </th>
            <th>AI建议</th>
            <th>简历</th>
            <th @click="toggleSort('ai_match_score')" class="sortable">
              匹配度
              <span class="sort-icon" :class="getSortClass('ai_match_score')">
                {{ getSortIcon('ai_match_score') }}
              </span>
            </th>
            <th @click="toggleSort('final_status')" class="sortable">
              当前状态
              <span class="sort-icon" :class="getSortClass('final_status')">
                {{ getSortIcon('final_status') }}
              </span>
            </th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(a, index) in paginatedList" :key="a.id">
            <td class="checkbox-col">
              <input
                type="checkbox"
                :value="a.id"
                v-model="selectedIds"
              />
            </td>
            <td class="rank-col">{{ index + (currentPage - 1) * pageSize + 1 }}</td>
            <td>{{ a.student_name }}</td>
            <td>{{ a.job_title }}</td>
            <td>{{ a.job_company }}</td>
            <td class="suggestion-cell">
              <button class="btn-link" @click="viewSuggestion(a)">
                {{ truncateText(a.ai_suggestion, 15) }}
              </button>
            </td>
            <td>
              <button class="btn-link" @click="viewResume(a)">
                查看简历
              </button>
            </td>
            <td>
              <span class="score-badge" :class="getScoreClass(a.ai_match_score)">
                {{ a.ai_match_score || '-' }}
              </span>
            </td>
            <td>
              <span class="status-badge" :class="getStatusClass(a.final_status)">
                {{ a.final_status }}
              </span>
            </td>
            <td class="actions">
              <button
                v-if="a.final_status === '待审核' || a.final_status === '建议通过' || a.final_status === '建议不通过'"
                class="btn-success btn-xs"
                @click="review(a.id, 'pass')"
              >通过</button>
              <button
                v-if="a.final_status === '待审核' || a.final_status === '建议通过' || a.final_status === '建议不通过'"
                class="btn-danger btn-xs"
                @click="review(a.id, 'reject')"
              >不通过</button>
              <span v-if="a.final_status === '已通过'" class="status-badge status-pass">已通过</span>
              <span v-if="a.final_status === '未通过'" class="status-badge status-reject">未通过</span>
            </td>
          </tr>
          <tr v-if="filteredList.length === 0">
            <td colspan="10" class="empty-cell">暂无符合条件的数据</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div v-if="filteredList.length > 0" class="pagination">
        <button
          class="btn-page"
          :disabled="currentPage === 1"
          @click="currentPage--"
        >上一页</button>
        <span class="page-info">第 {{ currentPage }} / {{ totalPages }} 页</span>
        <button
          class="btn-page"
          :disabled="currentPage === totalPages"
          @click="currentPage++"
        >下一页</button>
        <div class="page-size-selector">
          <span>每页</span>
          <select v-model.number="pageSize" @change="currentPage = 1">
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
          <span>条</span>
        </div>
      </div>
    </div>

    <!-- AI建议弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showSuggestionModal" class="modal-overlay" @click="showSuggestionModal = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>AI建议详情</h3>
              <button class="modal-close" @click="showSuggestionModal = false">&times;</button>
            </div>
            <div class="modal-body" v-if="selectedItem">
              <div class="detail-row">
                <span class="detail-label">学生：</span>
                <span class="detail-value">{{ selectedItem.student_name }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">岗位：</span>
                <span class="detail-value">{{ selectedItem.job_title }}</span>
              </div>
              <div class="detail-row block">
                <span class="detail-label">AI建议：</span>
                <div class="detail-value suggestion-box">{{ selectedItem.ai_suggestion || '暂无建议' }}</div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="showSuggestionModal = false">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 简历查看弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showResumeModal" class="modal-overlay" @click="showResumeModal = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>查看简历 - {{ selectedItem?.student_name }}</h3>
              <button class="modal-close" @click="showResumeModal = false">&times;</button>
            </div>
            <div class="modal-body" v-if="selectedItem">
              <div class="file-info">
                <span class="file-name">{{ selectedItem.resume_file_name || '未命名' }}</span>
                <button v-if="resumeUrl" class="btn-download" @click="downloadResume">
                  下载文件
                </button>
              </div>
              <div class="pdf-viewer-wrapper">
                <PdfViewer v-if="resumeUrl" :url="resumeUrl" />
                <div v-else class="no-file">
                  <p>无法加载简历文件</p>
                  <p class="file-path" v-if="selectedItem?.resume_file_path">路径: {{ selectedItem.resume_file_path }}</p>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="showResumeModal = false">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 修改简历成绩弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showScoreEditModal" class="modal-overlay" @click="closeScoreEditModal">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>复核通过 - 修改简历成绩</h3>
              <button class="modal-close" @click="closeScoreEditModal">&times;</button>
            </div>
            <div class="modal-body" v-if="selectedItem">
              <div class="detail-row">
                <span class="detail-label">学生：</span>
                <span class="detail-value">{{ selectedItem.student_name }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">岗位：</span>
                <span class="detail-value">{{ selectedItem.job_title }}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">当前成绩：</span>
                <span class="detail-value score-current">{{ selectedItem.resume_score || '-' }}</span>
              </div>
              <div class="detail-row score-edit-row">
                <span class="detail-label">修改成绩：</span>
                <input
                  type="number"
                  class="input score-input"
                  v-model.number="newResumeScore"
                  min="0"
                  max="100"
                  placeholder="输入0-100之间的分数"
                />
              </div>
              <p class="score-hint">不修改则保持当前成绩，直接点击确认通过</p>
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" @click="closeScoreEditModal">取消</button>
              <button class="btn-success" @click="confirmPassWithScore" :disabled="processing">
                {{ processing ? '处理中...' : '确认通过' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'
import PdfViewer from '../../components/PdfViewer.vue'

const { proxy } = getCurrentInstance()

const list = ref([])
const selectedIds = ref([])
const showSuggestionModal = ref(false)
const showResumeModal = ref(false)
const showScoreEditModal = ref(false)
const selectedItem = ref(null)
const resumeUrl = ref('')
const newResumeScore = ref(null)
const processing = ref(false)
const pendingPassId = ref(null)

// API 基础 URL
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

// 筛选条件
const filters = ref({
  studentName: '',
  jobTitle: '',
  company: '',
  minScore: null,
  maxScore: null,
  status: 'all'
})

// 排序
const sortField = ref('created_at')
const sortOrder = ref('desc')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)

onMounted(() => load())
async function load() {
  list.value = await request.get('/api/applications/review')
}

// 过滤后的数据
const filteredList = computed(() => {
  let result = list.value

  // 学生姓名筛选
  if (filters.value.studentName) {
    const keyword = filters.value.studentName.toLowerCase()
    result = result.filter(a => a.student_name && a.student_name.toLowerCase().includes(keyword))
  }

  // 岗位筛选
  if (filters.value.jobTitle) {
    const keyword = filters.value.jobTitle.toLowerCase()
    result = result.filter(a => a.job_title && a.job_title.toLowerCase().includes(keyword))
  }

  // 公司筛选
  if (filters.value.company) {
    const keyword = filters.value.company.toLowerCase()
    result = result.filter(a => a.job_company && a.job_company.toLowerCase().includes(keyword))
  }

  // 匹配度范围筛选
  if (filters.value.minScore !== null && filters.value.minScore !== '') {
    result = result.filter(a => (a.ai_match_score || 0) >= filters.value.minScore)
  }
  if (filters.value.maxScore !== null && filters.value.maxScore !== '') {
    result = result.filter(a => (a.ai_match_score || 0) <= filters.value.maxScore)
  }

  // 状态筛选
  if (filters.value.status !== 'all') {
    result = result.filter(a => a.final_status === filters.value.status)
  }

  // 排序
  result = [...result].sort((a, b) => {
    let aVal = a[sortField.value]
    let bVal = b[sortField.value]

    // 处理null/undefined
    if (aVal === null || aVal === undefined) aVal = ''
    if (bVal === null || bVal === undefined) bVal = ''

    // 数字类型比较
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortOrder.value === 'asc' ? aVal - bVal : bVal - aVal
    }

    // 字符串比较
    aVal = String(aVal).toLowerCase()
    bVal = String(bVal).toLowerCase()
    if (sortOrder.value === 'asc') {
      return aVal > bVal ? 1 : aVal < bVal ? -1 : 0
    } else {
      return aVal < bVal ? 1 : aVal > bVal ? -1 : 0
    }
  })

  return result
})

// 分页后的数据
const paginatedList = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredList.value.slice(start, end)
})

// 总页数
const totalPages = computed(() => {
  return Math.ceil(filteredList.value.length / pageSize.value) || 1
})

// 是否全选
const isAllSelected = computed(() => {
  return paginatedList.value.length > 0 && paginatedList.value.every(a => selectedIds.value.includes(a.id))
})

function toggleSelectAll() {
  if (isAllSelected.value) {
    paginatedList.value.forEach(a => {
      const idx = selectedIds.value.indexOf(a.id)
      if (idx > -1) selectedIds.value.splice(idx, 1)
    })
  } else {
    paginatedList.value.forEach(a => {
      if (!selectedIds.value.includes(a.id)) {
        selectedIds.value.push(a.id)
      }
    })
  }
}

function applyFilters() {
  currentPage.value = 1
  selectedIds.value = []
}

function resetFilters() {
  filters.value = {
    studentName: '',
    jobTitle: '',
    company: '',
    minScore: null,
    maxScore: null,
    status: 'all'
  }
  currentPage.value = 1
  selectedIds.value = []
}

function toggleSort(field) {
  if (sortField.value === field) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortOrder.value = 'desc'
  }
}

function getSortClass(field) {
  return sortField.value === field ? 'active' : ''
}

function getSortIcon(field) {
  if (sortField.value !== field) return ''
  return sortOrder.value === 'asc' ? '▲' : '▼'
}

function getScoreClass(score) {
  if (!score) return ''
  if (score >= 80) return 'score-high'
  if (score >= 60) return 'score-medium'
  return 'score-low'
}

function getStatusClass(status) {
  switch (status) {
    case '已通过': return 'status-pass'
    case '未通过': return 'status-reject'
    case '待审核': return 'status-pending'
    case '建议通过': return 'status-pending'
    case '建议不通过': return 'status-pending'
    default: return ''
  }
}

function truncateText(text, length) {
  if (!text) return '查看'
  if (text.length <= length) return text
  return text.slice(0, length) + '...'
}

function viewSuggestion(item) {
  selectedItem.value = item
  showSuggestionModal.value = true
}

function viewResume(item) {
  selectedItem.value = item
  // 处理简历文件 URL
  let filePath = item.resume_file_path || ''
  console.log('Raw file_path:', filePath)

  if (filePath.startsWith('http')) {
    // 对象存储 URL，直接使用
    resumeUrl.value = filePath
  } else {
    // 本地存储路径处理
    // 提取 uploads 目录后的相对路径部分
    let relativePath = ''

    if (filePath.includes('uploads/')) {
      // 从 uploads/ 开始提取
      const match = filePath.match(/uploads\/.+/)
      if (match) {
        relativePath = '/' + match[0]
      }
    }

    resumeUrl.value = relativePath ? `${API_BASE_URL}${relativePath}` : ''
  }
  console.log('Final resumeUrl:', resumeUrl.value)
  showResumeModal.value = true
}

async function review(id, action) {
  if (action === 'pass') {
    // 点击通过时弹出修改成绩弹窗
    const item = list.value.find(a => a.id === id)
    if (item) {
      selectedItem.value = item
      newResumeScore.value = item.resume_score || null
      pendingPassId.value = id
      showScoreEditModal.value = true
    }
  } else {
    // 不通过直接处理
    try {
      await request.post(`/api/applications/${id}/review`, { action })
      selectedIds.value = selectedIds.value.filter(sid => sid !== id)
      await load()
    } catch (error) {
      console.error('审核失败:', error)
      await load()
    }
  }
}

function closeScoreEditModal() {
  showScoreEditModal.value = false
  selectedItem.value = null
  newResumeScore.value = null
  pendingPassId.value = null
  processing.value = false
}

async function confirmPassWithScore() {
  if (!pendingPassId.value) return

  processing.value = true
  try {
    // 如果输入了新成绩，先更新简历成绩
    if (newResumeScore.value !== null && newResumeScore.value !== selectedItem.value?.resume_score) {
      await request.post(`/api/resumes/${selectedItem.value.resume_id}/score`, {
        score: newResumeScore.value
      })
    }

    // 然后通过申请
    await request.post(`/api/applications/${pendingPassId.value}/review`, { action: 'pass' })

    selectedIds.value = selectedIds.value.filter(sid => sid !== pendingPassId.value)
    closeScoreEditModal()
    await load()
  } catch (error) {
    console.error('审核失败:', error)
    await proxy.$alert(error.response?.data?.message || '操作失败')
    processing.value = false
  }
}

async function batchReview(action) {
  if (selectedIds.value.length === 0) return

  // 批量通过暂时不支持修改成绩，使用确认框
  if (action === 'pass') {
    try {
      await proxy.$confirm(`确定要通过选中的 ${selectedIds.value.length} 条记录吗？\n\n（批量通过不会修改简历成绩，如需修改请单独操作）`)
    } catch {
      return
    }
  } else {
    try {
      await proxy.$confirm(`确定要拒绝选中的 ${selectedIds.value.length} 条记录吗？`)
    } catch {
      return
    }
  }

  // 先保存选中的ID
  const idsToProcess = [...selectedIds.value]
  selectedIds.value = []

  // 批量处理
  const promises = idsToProcess.map(id =>
    request.post(`/api/applications/${id}/review`, { action }).catch(() => null)
  )
  await Promise.all(promises)

  // 重新加载数据，服务器会返回正确的列表
  await load()
}

function downloadResume() {
  if (!resumeUrl.value) return
  const link = document.createElement('a')
  link.href = resumeUrl.value
  link.download = selectedItem.value?.resume_file_name || '简历.pdf'
  link.target = '_blank'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// 导出为Excel (CSV格式)
async function exportToExcel() {
  if (filteredList.value.length === 0) {
    await proxy.$alert('没有数据可导出')
    return
  }

  // 表头
  const headers = ['姓名', '公司', '岗位', '简历评分', '是否通过']

  // 数据行
  const rows = filteredList.value.map(item => [
    item.student_name || '',
    item.job_company || '',
    item.job_title || '',
    item.resume_score || '-',
    item.final_status === '已通过' ? '是' : '否'
  ])

  // 构建CSV内容
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => {
      // 处理包含逗号或引号的单元格
      const cellStr = String(cell || '')
      if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
        return `"${cellStr.replace(/"/g, '""')}"`
      }
      return cellStr
    }).join(','))
  ].join('\n')

  // 添加BOM以支持中文
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })

  // 下载文件
  const link = document.createElement('a')
  const timestamp = new Date().toLocaleDateString().replace(/\//g, '-')
  link.href = URL.createObjectURL(blob)
  link.download = `投递复核数据_${timestamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(link.href)
}
</script>

<style scoped>
/* 组件特定样式 - 工具栏扩展 */
.filter-row {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
  align-items: flex-end;
  margin-bottom: 15px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filter-label {
  font-size: 13px;
  color: #666;
}

.filter-group .input {
  min-width: 100px;
}

.filter-group input[type="text"] {
  min-width: 120px;
}

.range-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.range-inputs .input {
  width: 60px;
  min-width: 60px;
}

.range-separator {
  color: #666;
  font-size: 13px;
}

.toolbar-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 15px;
  border-top: 1px solid #f0f0f0;
}

.result-count {
  font-size: 13px;
  color: #999;
}

.batch-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.export-icon {
  margin-right: 4px;
}

.selected-count {
  font-size: 13px;
  color: #009688;
}

/* 表格排序样式 */
.sortable {
  cursor: pointer;
  user-select: none;
  position: relative;
  padding-right: 20px !important;
}

.sortable:hover {
  background-color: rgba(102, 126, 234, 0.1);
}

.sort-icon {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  color: #999;
  font-size: 12px;
  line-height: 1;
}

.sort-icon.active {
  color: #667eea;
}

/* 复选框列 */
.checkbox-col {
  width: 40px;
  text-align: center;
}

.checkbox-col input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

/* AI建议单元格 */
.suggestion-cell {
  max-width: 120px;
}

/* 匹配度徽章 */
.score-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 8px;
  min-width: 36px;
  font-weight: 600;
}

.score-high {
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
  color: #fff;
}

.score-medium {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  color: #fff;
}

.score-low {
  background: linear-gradient(135deg, #f87171 0%, #ef4444 100%);
  color: #fff;
}

/* 状态徽章 */
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1px solid transparent;
}

.status-pass {
  background: linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%);
  color: #047857;
  border-color: #6ee7b7;
}

.status-reject {
  background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%);
  color: #b91c1c;
  border-color: #fca5a5;
}

.status-pending {
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  color: #b45309;
  border-color: #fcd34d;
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

/* 分页样式覆盖 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 0;
  border-top: 1px solid #e6e6e6;
}

.page-size-selector {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: #666;
  margin-left: 10px;
}

.page-size-selector select {
  padding: 0 5px;
  height: 28px;
  border: 1px solid #e2e2e2;
  border-radius: 2px;
  background: #fff;
  font-size: 13px;
  color: #333;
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
  z-index: 9999;
  padding: 15px;
}

.modal-container {
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 800px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  animation: modal-slide-in 0.3s ease-out;
}

@keyframes modal-slide-in {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e293b;
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #94a3b8;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.2s;
}

.modal-close:hover {
  background: #f1f5f9;
  color: #64748b;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid #f1f5f9;
  flex-shrink: 0;
}

/* 详情样式 */
.detail-row {
  display: flex;
  margin-bottom: 16px;
  line-height: 1.6;
}

.detail-row.block {
  flex-direction: column;
}

.detail-label {
  color: #64748b;
  font-size: 0.9rem;
  width: 80px;
  flex-shrink: 0;
  font-weight: 500;
}

.detail-value {
  color: #1e293b;
  font-size: 0.95rem;
}

.suggestion-box {
  margin-top: 8px;
  padding: 16px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #475569;
}

/* PDF 查看器样式 */
.file-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
}

.file-info .file-name {
  font-size: 14px;
  color: #1e293b;
  font-weight: 500;
}

.btn-download {
  padding: 8px 16px;
  font-size: 13px;
  color: #fff;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-download:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.pdf-viewer-wrapper {
  width: 100%;
  height: 500px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}

.no-file {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #94a3b8;
  font-size: 14px;
  text-align: center;
  padding: 20px;
}

.no-file p {
  margin: 5px 0;
}

.no-file .file-path {
  font-size: 12px;
  color: #64748b;
  word-break: break-all;
  max-width: 100%;
}

/* 成绩修改弹窗样式 */
.score-current {
  font-size: 1.25rem;
  font-weight: 700;
  color: #667eea;
}

.score-edit-row {
  align-items: center;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px dashed #e2e8f0;
}

.score-input {
  width: 120px;
  padding: 10px 14px;
  border: 1.5px solid #e2e8f0;
  border-radius: 10px;
  font-size: 1rem;
  text-align: center;
  transition: all 0.2s;
}

.score-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.score-hint {
  color: #94a3b8;
  font-size: 13px;
  margin-top: 1rem;
  text-align: center;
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

@media (max-width: 768px) {
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-group {
    width: 100%;
  }

  .filter-group .input,
  .range-inputs .input {
    width: 100%;
    min-width: auto;
  }

  .range-inputs {
    justify-content: flex-start;
  }

  .range-inputs .input {
    flex: 1;
    max-width: 120px;
  }

  .toolbar-actions {
    flex-direction: column;
    gap: 10px;
    align-items: stretch;
  }

  .batch-actions {
    justify-content: center;
  }

  .suggestion-cell {
    max-width: 80px;
  }

  .modal-container {
    max-width: 100%;
    margin: 10px;
  }
}

@media (max-width: 480px) {
  .modal-container {
    max-height: 90vh;
    margin: 10px;
  }
}
</style>
