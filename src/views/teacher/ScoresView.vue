<template>
  <div>
    <h2 class="page-title">学生成绩</h2>

    <!-- 工具栏 -->
    <div class="card toolbar">
      <div class="toolbar-left">
        <button class="btn-success" @click="exportToExcel">
          <span>📊 导出成绩</span>
        </button>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="card filter-bar">
      <div class="filter-item">
        <label>姓名</label>
        <input class="input" v-model="filterName" placeholder="搜索姓名" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>最低综合成绩</label>
        <input class="input" type="number" v-model.number="filterMinScore" placeholder="0-100" min="0" max="100" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>最高综合成绩</label>
        <input class="input" type="number" v-model.number="filterMaxScore" placeholder="0-100" min="0" max="100" @input="handleFilterChange" />
      </div>
      <button class="btn-secondary" @click="resetFilter">重置</button>
    </div>

    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th @click="toggleSort('real_name')" class="sortable">
              姓名
              <span class="sort-icon">{{ getSortIcon('real_name') }}</span>
            </th>
            <th @click="toggleSort('resume_score')" class="sortable">
              简历分
              <span class="sort-icon">{{ getSortIcon('resume_score') }}</span>
            </th>
            <th @click="toggleSort('interview_avg_score')" class="sortable">
              面试平均分
              <span class="sort-icon">{{ getSortIcon('interview_avg_score') }}</span>
            </th>
            <th @click="toggleSort('final_score')" class="sortable">
              综合成绩
              <span class="sort-icon">{{ getSortIcon('final_score') }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(s, index) in paginatedScores" :key="s.student_id">
            <td class="rank-col">{{ (currentPage - 1) * pageSize + index + 1 }}</td>
            <td>{{ s.real_name || s.username }}</td>
            <td>
              <div class="editable-cell">
                <template v-if="editingId === s.student_id">
                  <input
                    type="number"
                    v-model.number="editValue"
                    class="edit-input"
                    min="0"
                    max="100"
                    @blur="saveEdit(s)"
                    @keyup.enter="saveEdit(s)"
                    @keyup.esc="cancelEdit"
                    ref="editInput"
                  />
                  <span class="edit-hint">回车保存</span>
                </template>
                <template v-else>
                  <span class="score-text">{{ formatScore(s.resume_score) }}</span>
                  <button class="btn-edit" @click="startEdit(s)">编辑</button>
                </template>
              </div>
            </td>
            <td>{{ formatScore(s.interview_avg_score) }}</td>
            <td><strong class="final-score">{{ formatScore(s.final_score) }}</strong></td>
          </tr>
          <tr v-if="paginatedScores.length === 0">
            <td colspan="5" class="empty-cell">暂无成绩数据</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页栏 -->
      <div class="pagination-bar" v-if="filteredAndSortedScores.length > 0">
        <div class="pagination-info">
          共 {{ filteredAndSortedScores.length }} 条记录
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
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, getCurrentInstance, computed } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const scores = ref([])
const editingId = ref(null)
const editValue = ref(0)
const editInput = ref(null)

// 筛选条件
const filterName = ref('')
const filterMinScore = ref('')
const filterMaxScore = ref('')

// 排序
const sortField = ref('final_score')
const sortOrder = ref('desc')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)

function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}

onMounted(async () => { scores.value = await request.get('/api/scores') })

// 筛选后的成绩列表
const filteredScores = computed(() => {
  return scores.value.filter(s => {
    // 姓名筛选
    if (filterName.value) {
      const name = (s.real_name || s.username || '').toLowerCase()
      if (!name.includes(filterName.value.toLowerCase())) return false
    }
    // 最低成绩筛选
    if (filterMinScore.value !== '' && filterMinScore.value !== null) {
      if ((s.final_score || 0) < filterMinScore.value) return false
    }
    // 最高成绩筛选
    if (filterMaxScore.value !== '' && filterMaxScore.value !== null) {
      if ((s.final_score || 0) > filterMaxScore.value) return false
    }
    return true
  })
})

// 筛选并排序后的成绩列表
const filteredAndSortedScores = computed(() => {
  const result = [...filteredScores.value]
  result.sort((a, b) => {
    let aVal = a[sortField.value]
    let bVal = b[sortField.value]
    // 处理 null 和 undefined
    if (aVal === null || aVal === undefined) aVal = 0
    if (bVal === null || bVal === undefined) bVal = 0
    // 姓名字段使用字符串比较
    if (sortField.value === 'real_name') {
      const aName = (a.real_name || a.username || '').toLowerCase()
      const bName = (b.real_name || b.username || '').toLowerCase()
      return sortOrder.value === 'asc' ? aName.localeCompare(bName) : bName.localeCompare(aName)
    }
    // 数字字段比较
    return sortOrder.value === 'asc' ? aVal - bVal : bVal - aVal
  })
  return result
})

// 总页数
const totalPages = computed(() => {
  return Math.ceil(filteredAndSortedScores.value.length / pageSize.value) || 1
})

// 分页后的成绩列表
const paginatedScores = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredAndSortedScores.value.slice(start, end)
})

// 切换排序
function toggleSort(field) {
  if (sortField.value === field) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortField.value = field
    sortOrder.value = 'desc'
  }
}

// 获取排序图标
function getSortIcon(field) {
  if (sortField.value !== field) return '⇅'
  return sortOrder.value === 'asc' ? '↑' : '↓'
}

// 筛选变化处理
function handleFilterChange() {
  // 筛选条件变化时重置到第一页
  currentPage.value = 1
}

// 每页条数变化
function handlePageSizeChange() {
  currentPage.value = 1
}

// 重置筛选
function resetFilter() {
  filterName.value = ''
  filterMinScore.value = ''
  filterMaxScore.value = ''
  currentPage.value = 1
}

// 导出成绩到 Excel
function exportToExcel() {
  const headers = ['序号', '姓名', '简历分', '面试平均分', '综合成绩']
  const rows = filteredAndSortedScores.value.map((s, index) => [
    index + 1,
    s.real_name || s.username || '-',
    formatScore(s.resume_score),
    formatScore(s.interview_avg_score),
    formatScore(s.final_score)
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
  link.download = `学生成绩_${timestamp}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

function startEdit(student) {
  editingId.value = student.student_id
  editValue.value = student.resume_score || 0
  nextTick(() => {
    editInput.value?.focus()
    editInput.value?.select()
  })
}

function cancelEdit() {
  editingId.value = null
  editValue.value = 0
}

async function saveEdit(student) {
  if (editValue.value < 0 || editValue.value > 100) {
    await proxy.$alert('评分必须在 0-100 之间')
    return
  }

  try {
    await request.put(`/api/scores/${student.student_id}/resume-score`, {
      resume_score: editValue.value
    })

    // 更新本地数据
    student.resume_score = editValue.value

    // 重新加载以获取更新的综合成绩
    scores.value = await request.get('/api/scores')

    editingId.value = null
  } catch (error) {
    const msg = error.response?.data?.message || '保存失败'
    await proxy.$alert(msg)
  }
}
</script>

<style scoped>
/* ScoresView 特有样式 */

/* 排序表头 */
.data-table th.sortable {
  cursor: pointer;
  user-select: none;
}

.sort-icon {
  margin-left: 5px;
  font-size: 12px;
  color: #999;
}

/* 可编辑单元格 */
.editable-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-text {
  display: inline-block;
  min-width: 40px;
}

.edit-input {
  width: 60px;
  padding: 4px 8px;
  border: 1px solid #009688;
  border-radius: 2px;
  font-size: 13px;
  text-align: center;
}

.edit-input:focus {
  outline: none;
  border-color: #1e9fff;
}

.edit-hint {
  font-size: 12px;
  color: #999;
}

.btn-edit {
  padding: 2px 8px;
  font-size: 12px;
  color: #009688;
  background: #fff;
  border: 1px solid #009688;
  border-radius: 2px;
  cursor: pointer;
  opacity: 0;
  transition: all 0.1s;
}

.data-table tbody tr:hover .btn-edit {
  opacity: 1;
}

.btn-edit:hover {
  background: #009688;
  color: #fff;
}

/* 综合成绩 */
.final-score {
  color: #009688;
  font-weight: 600;
}
</style>
