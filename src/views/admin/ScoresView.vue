<template>
  <div>
    <h2 class="page-title">成绩总览</h2>

    <!-- 筛选和工具栏 -->
    <div class="card toolbar">
      <div class="filter-row">
        <div class="filter-group">
          <span class="filter-label">搜索姓名</span>
          <input
            v-model="filters.name"
            type="text"
            class="input"
            placeholder="输入姓名或用户名"
            @input="applyFilters"
          />
        </div>
        <div class="filter-group">
          <span class="filter-label">综合成绩范围</span>
          <div class="range-inputs">
            <input
              v-model.number="filters.minScore"
              type="number"
              class="input"
              placeholder="最低分"
              min="0"
              max="100"
              @input="applyFilters"
            />
            <span class="range-separator">~</span>
            <input
              v-model.number="filters.maxScore"
              type="number"
              class="input"
              placeholder="最高分"
              min="0"
              max="100"
              @input="applyFilters"
            />
          </div>
        </div>
        <div class="filter-group">
          <span class="filter-label">面试状态</span>
          <select v-model="filters.interviewStatus" class="input" @change="applyFilters">
            <option value="all">全部</option>
            <option value="completed">已面试</option>
            <option value="pending">未面试</option>
          </select>
        </div>
        <button class="btn-secondary" @click="resetFilters">重置筛选</button>
      </div>
      <div class="toolbar-actions">
        <span class="result-count">共 {{ filteredScores.length }} 条记录</span>
        <button class="btn-export" @click="exportToExcel">
          <span>导出Excel</span>
        </button>
      </div>
    </div>

    <div class="card">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">排名</th>
            <th @click="toggleSort('real_name')" class="sortable">
              姓名
              <span class="sort-icon" :class="getSortClass('real_name')">
                {{ getSortIcon('real_name') }}
              </span>
            </th>
            <th @click="toggleSort('resume_score')" class="sortable">
              简历分
              <span class="sort-icon" :class="getSortClass('resume_score')">
                {{ getSortIcon('resume_score') }}
              </span>
            </th>
            <th @click="toggleSort('interview_avg_score')" class="sortable">
              面试成绩
              <span class="sort-icon" :class="getSortClass('interview_avg_score')">
                {{ getSortIcon('interview_avg_score') }}
              </span>
            </th>
            <th @click="toggleSort('final_score')" class="sortable">
              综合成绩
              <span class="sort-icon" :class="getSortClass('final_score')">
                {{ getSortIcon('final_score') }}
              </span>
            </th>
            <th>AI评语</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(s, index) in paginatedScores" :key="s.student_id">
            <td class="rank-col">
              <span class="rank-badge" :class="getRankClass(index + (currentPage - 1) * pageSize)">
                {{ index + (currentPage - 1) * pageSize + 1 }}
              </span>
            </td>
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ formatScore(s.resume_score) }}</td>
            <td>{{ formatScore(s.interview_avg_score) }}</td>
            <td><strong>{{ formatScore(s.final_score) }}</strong></td>
            <td class="feedback-cell">
              <template v-if="s.interview_avg_score > 0">
                <div class="feedback-preview">{{ truncateText(s.ai_feedback, 50) }}</div>
                <button v-if="s.ai_feedback && s.ai_feedback.length > 50" class="btn-link" @click="viewFeedback(s.ai_feedback)">查看详情</button>
              </template>
              <template v-else>
                <span class="no-feedback">暂无评语（待面试评分）</span>
              </template>
            </td>
          </tr>
          <tr v-if="filteredScores.length === 0">
            <td colspan="6" class="empty-cell">暂无符合条件的数据</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div v-if="filteredScores.length > 0" class="pagination">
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

    <!-- 评语详情弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showFeedbackModal" class="modal-overlay" @click="showFeedbackModal = false">
          <div class="modal-container feedback-modal" @click.stop>
            <div class="modal-header">
              <h3>AI评语详情</h3>
              <button class="modal-close" @click="showFeedbackModal = false">&times;</button>
            </div>
            <div class="modal-body">
              <pre class="feedback-full">{{ currentFeedback }}</pre>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="showFeedbackModal = false">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
const showFeedbackModal = ref(false)
const currentFeedback = ref('')

// 筛选条件
const filters = ref({
  name: '',
  minScore: null,
  maxScore: null,
  interviewStatus: 'all'
})

// 排序
const sortField = ref('final_score')
const sortOrder = ref('desc')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)

onMounted(async () => { scores.value = await request.get('/api/scores') })

// 过滤后的数据
const filteredScores = computed(() => {
  let result = scores.value

  // 姓名筛选
  if (filters.value.name) {
    const keyword = filters.value.name.toLowerCase()
    result = result.filter(s =>
      (s.real_name && s.real_name.toLowerCase().includes(keyword)) ||
      (s.username && s.username.toLowerCase().includes(keyword))
    )
  }

  // 综合成绩范围筛选
  if (filters.value.minScore !== null && filters.value.minScore !== '') {
    result = result.filter(s => s.final_score >= filters.value.minScore)
  }
  if (filters.value.maxScore !== null && filters.value.maxScore !== '') {
    result = result.filter(s => s.final_score <= filters.value.maxScore)
  }

  // 面试状态筛选
  if (filters.value.interviewStatus === 'completed') {
    result = result.filter(s => s.interview_avg_score > 0)
  } else if (filters.value.interviewStatus === 'pending') {
    result = result.filter(s => !s.interview_avg_score || s.interview_avg_score === 0)
  }

  // 排序
  result = [...result].sort((a, b) => {
    const aVal = a[sortField.value] || 0
    const bVal = b[sortField.value] || 0
    if (sortOrder.value === 'asc') {
      return aVal > bVal ? 1 : aVal < bVal ? -1 : 0
    } else {
      return aVal < bVal ? 1 : aVal > bVal ? -1 : 0
    }
  })

  return result
})

// 分页后的数据
const paginatedScores = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredScores.value.slice(start, end)
})

// 总页数
const totalPages = computed(() => {
  return Math.ceil(filteredScores.value.length / pageSize.value) || 1
})

function applyFilters() {
  currentPage.value = 1
}

function resetFilters() {
  filters.value = {
    name: '',
    minScore: null,
    maxScore: null,
    interviewStatus: 'all'
  }
  currentPage.value = 1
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
  // layui风格：未排序时显示占位，排序后显示三角形
  if (sortField.value !== field) return ''
  // 使用更明显的三角形符号
  return sortOrder.value === 'asc' ? '▲' : '▼'
}

function getRankClass(index) {
  if (index === 0) return 'rank-1'
  if (index === 1) return 'rank-2'
  if (index === 2) return 'rank-3'
  return ''
}

function truncateText(text, length) {
  if (!text) return '-'
  if (text.length <= length) return text
  return text.slice(0, length) + '...'
}

function viewFeedback(feedback) {
  currentFeedback.value = feedback
  showFeedbackModal.value = true
}

// 格式化分数，保留两位小数
function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}

// 导出Excel功能
function exportToExcel() {
  const data = filteredScores.value
  if (data.length === 0) {
    alert('没有可导出的数据')
    return
  }

  // 构建CSV内容
  const headers = ['排名', '姓名', '用户名', '简历分', '面试成绩', '综合成绩']
  const rows = data.map((s, index) => [
    index + 1,
    s.real_name || '',
    s.username || '',
    formatScore(s.resume_score),
    formatScore(s.interview_avg_score),
    formatScore(s.final_score)
  ])

  // 处理特殊字符，添加引号
  const escapeCell = (cell) => {
    const str = String(cell)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return '"' + str.replace(/"/g, '""') + '"'
    }
    return str
  }

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(escapeCell).join(','))
  ].join('\n')

  // 添加BOM以支持中文
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })

  // 下载文件
  const link = document.createElement('a')
  const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-')
  link.href = URL.createObjectURL(blob)
  link.download = `成绩总览_${timestamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(link.href)
}
</script>

<style scoped>
.page-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 15px; }

/* 工具栏样式 - layui风格 */
.toolbar {
  margin-bottom: 15px;
  padding: 15px;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  background: #fff;
}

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
  padding: 5px 10px;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  font-size: 13px;
  min-width: 100px;
  height: 32px;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.15s;
}

.filter-group .input:focus {
  border-color: #009688;
}

.filter-group input[type="text"] {
  min-width: 150px;
}

.range-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.range-inputs .input {
  width: 70px;
  min-width: 70px;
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

.btn-export {
  padding: 0 15px;
  height: 32px;
  line-height: 32px;
  font-size: 13px;
  color: #fff;
  background: #009688;
  border: 1px solid #009688;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.1s;
}

.btn-export:hover {
  opacity: 0.8;
}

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

/* 表格排序样式 - layui风格 */
.sortable {
  cursor: pointer;
  user-select: none;
  position: relative;
  padding-right: 20px !important;
}

.sortable:hover {
  background-color: #e8e8e8;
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
  color: #1e9fff;
}

/* 排名样式 */
.rank-col {
  width: 60px;
  text-align: center;
}

.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 2px;
  font-size: 12px;
  font-weight: 600;
  color: #333;
  background: transparent;
}

.rank-badge.rank-1 {
  background: #ff5722;
  color: #fff;
}

.rank-badge.rank-2 {
  background: #ffb800;
  color: #fff;
}

.rank-badge.rank-3 {
  background: #1e9fff;
  color: #fff;
}

.feedback-cell {
  max-width: 280px;
}

.feedback-preview {
  color: #666;
  line-height: 1.6;
  margin-bottom: 4px;
  font-size: 13px;
}

.btn-link {
  background: none;
  border: none;
  color: #1e9fff;
  cursor: pointer;
  font-size: 13px;
  padding: 0;
  text-decoration: none;
}

.btn-link:hover {
  color: #0c7cd5;
  text-decoration: underline;
}

.no-feedback {
  color: #999;
  font-size: 13px;
}

.empty-cell {
  text-align: center;
  color: #999;
  padding: 20px 15px;
}

/* 分页样式 - layui风格 */
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}

.btn-page {
  padding: 0 13px;
  height: 28px;
  line-height: 28px;
  font-size: 13px;
  color: #333;
  background: #fff;
  border: 1px solid #e2e2e2;
  border-radius: 2px;
  cursor: pointer;
  transition: all 0.1s ease;
}

.btn-page:hover:not(:disabled) {
  color: #009688;
  border-color: #009688;
}

.btn-page:disabled {
  color: #d2d2d2;
  cursor: not-allowed;
  border-color: #e2e2e2;
}

.page-info {
  font-size: 13px;
  color: #666;
  padding: 0 10px;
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
  max-width: 500px;
  max-height: 80vh;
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

.feedback-full {
  white-space: pre-wrap;
  color: #666;
  line-height: 1.8;
  margin: 0;
  font-family: inherit;
  font-size: 14px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px solid #f0f0f0;
  flex-shrink: 0;
}

.btn-primary {
  padding: 0 15px;
  height: 32px;
  line-height: 32px;
  font-size: 13px;
  color: #fff;
  background: #009688;
  border: 1px solid #009688;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-primary:hover {
  opacity: 0.8;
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

  .data-table {
    font-size: 13px;
  }

  .data-table th,
  .data-table td {
    padding: 8px 10px;
  }

  .feedback-cell {
    max-width: 120px;
  }

  .rank-col {
    width: 45px;
  }
}

@media (max-width: 480px) {
  .modal-container {
    max-height: 90vh;
    margin: 10px;
  }
}
</style>
