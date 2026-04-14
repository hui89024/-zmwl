<template>
  <div>
    <h2 class="page-title">面试成绩</h2>

    <!-- 签到二维码展示（如果启用） -->
    <div class="card qr-card" v-if="qrEnabled && qrDataUrl">
      <div class="qr-content">
        <div class="qr-label">扫码签到</div>
        <img :src="qrDataUrl" alt="签到二维码" class="qr-image" />
        <div class="qr-hint">学生扫码即可签到</div>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="card filter-bar">
      <div class="filter-item">
        <label>姓名</label>
        <input class="input" v-model="filterName" placeholder="搜索姓名" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>岗位</label>
        <input class="input" v-model="filterJob" placeholder="搜索岗位" @input="handleFilterChange" />
      </div>
      <button class="btn-secondary" @click="resetFilter">重置</button>
    </div>

    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th @click="toggleSort('student_name')" class="sortable">
              学生姓名
              <span class="sort-icon">{{ getSortIcon('student_name') }}</span>
            </th>
            <th @click="toggleSort('job_title')" class="sortable">
              岗位
              <span class="sort-icon">{{ getSortIcon('job_title') }}</span>
            </th>
            <th @click="toggleSort('company')" class="sortable">
              公司
              <span class="sort-icon">{{ getSortIcon('company') }}</span>
            </th>
            <th @click="toggleSort('expression_score')" class="sortable">
              表达能力
              <span class="sort-icon">{{ getSortIcon('expression_score') }}</span>
            </th>
            <th @click="toggleSort('knowledge_score')" class="sortable">
              专业知识
              <span class="sort-icon">{{ getSortIcon('knowledge_score') }}</span>
            </th>
            <th @click="toggleSort('adaptability_score')" class="sortable">
              应变能力
              <span class="sort-icon">{{ getSortIcon('adaptability_score') }}</span>
            </th>
            <th @click="toggleSort('professionalism_score')" class="sortable">
              职业素养
              <span class="sort-icon">{{ getSortIcon('professionalism_score') }}</span>
            </th>
            <th @click="toggleSort('total_score')" class="sortable">
              总分
              <span class="sort-icon">{{ getSortIcon('total_score') }}</span>
            </th>
            <th @click="toggleSort('created_at')" class="sortable">
              面试时间
              <span class="sort-icon">{{ getSortIcon('created_at') }}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in paginatedData" :key="item.id">
            <td class="rank-col">{{ (currentPage - 1) * pageSize + index + 1 }}</td>
            <td>{{ item.student_name || '未知' }}</td>
            <td>{{ item.job_title || '-' }}</td>
            <td>{{ item.company || '-' }}</td>
            <td>{{ formatScore(item.expression_score) }}</td>
            <td>{{ formatScore(item.knowledge_score) }}</td>
            <td>{{ formatScore(item.adaptability_score) }}</td>
            <td>{{ formatScore(item.professionalism_score) }}</td>
            <td><strong class="total-score">{{ formatScore(item.total_score) }}</strong></td>
            <td>{{ formatDate(item.created_at) }}</td>
          </tr>
          <tr v-if="paginatedData.length === 0">
            <td colspan="10" class="empty-cell">暂无面试记录</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页栏 -->
      <div class="pagination-bar" v-if="filteredAndSortedData.length > 0">
        <div class="pagination-info">
          共 {{ filteredAndSortedData.length }} 条记录
          <select class="page-size-select" v-model="pageSize" @change="handlePageSizeChange">
            <option :value="10">10条/页</option>
            <option :value="20">20条/页</option>
            <option :value="50">50条/页</option>
          </select>
        </div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="currentPage === 1" @click="currentPage--">上一页</button>
          <span class="page-info">第 {{ currentPage }} / {{ totalPages }} 页</span>
          <button class="btn-page" :disabled="currentPage === totalPages" @click="currentPage++">下一页</button>
        </div>
      </div>
    </div>

    <!-- 统计信息 -->
    <div class="stats" v-if="data.length > 0">
      <div class="stat-card">
        <span class="stat-label">面试人数</span>
        <span class="stat-value">{{ uniqueStudents }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">平均总分</span>
        <span class="stat-value">{{ averageScore }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">最高分</span>
        <span class="stat-value">{{ maxScore }}</span>
      </div>
      <div class="stat-card">
        <span class="stat-label">最低分</span>
        <span class="stat-value">{{ minScore }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import request from '../../utils/request.js'

const data = ref([])
const searchName = ref('')

// 二维码相关
const qrEnabled = ref(false)
const qrDataUrl = ref('')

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

// 筛选条件
const filterName = ref('')
const filterJob = ref('')

// 排序
const sortField = ref('created_at')
const sortOrder = ref('desc')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)

function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(1)
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

async function loadData() {
  try {
    const res = await request.get('/api/interviews/my-scores')
    data.value = res || []
  } catch (err) {
    console.error('加载面试成绩失败:', err)
  }
}

// 筛选后的数据
const filteredData = computed(() => {
  return data.value.filter(item => {
    if (filterName.value) {
      const name = (item.student_name || '').toLowerCase()
      if (!name.includes(filterName.value.toLowerCase())) return false
    }
    if (filterJob.value) {
      const job = (item.job_title || '').toLowerCase()
      if (!job.includes(filterJob.value.toLowerCase())) return false
    }
    return true
  })
})

// 筛选并排序后的数据
const filteredAndSortedData = computed(() => {
  const result = [...filteredData.value]
  result.sort((a, b) => {
    let aVal = a[sortField.value]
    let bVal = b[sortField.value]
    if (aVal === null || aVal === undefined) aVal = ''
    if (bVal === null || bVal === undefined) bVal = ''
    // 字符串字段比较
    if (typeof aVal === 'string' || typeof bVal === 'string') {
      const aStr = String(aVal).toLowerCase()
      const bStr = String(bVal).toLowerCase()
      return sortOrder.value === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
    }
    // 数字字段比较
    return sortOrder.value === 'asc' ? aVal - bVal : bVal - aVal
  })
  return result
})

// 总页数
const totalPages = computed(() => {
  return Math.ceil(filteredAndSortedData.value.length / pageSize.value) || 1
})

// 分页后的数据
const paginatedData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredAndSortedData.value.slice(start, end)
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
  currentPage.value = 1
}

// 每页条数变化
function handlePageSizeChange() {
  currentPage.value = 1
}

// 重置筛选
function resetFilter() {
  filterName.value = ''
  filterJob.value = ''
  currentPage.value = 1
}

// 统计
const uniqueStudents = computed(() => {
  const ids = new Set(data.value.map(item => item.student_id))
  return ids.size
})

const averageScore = computed(() => {
  if (data.value.length === 0) return 0
  const sum = data.value.reduce((acc, item) => acc + (item.total_score || 0), 0)
  return (sum / data.value.length).toFixed(2)
})

const maxScore = computed(() => {
  if (data.value.length === 0) return 0
  return Math.max(...data.value.map(item => item.total_score || 0))
})

const minScore = computed(() => {
  if (data.value.length === 0) return 0
  return Math.min(...data.value.map(item => item.total_score || 0))
})

onMounted(() => {
  loadData()
  loadQRStatus()
})
</script>

<style scoped>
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

.total-score {
  color: #0891b2;
  font-weight: 600;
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

/* 统计卡片 */
.stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  margin-top: 1.5rem;
}

.stat-card {
  background: white;
  padding: 1.25rem;
  border-radius: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.stat-label {
  font-size: 0.875rem;
  color: #64748b;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0891b2;
}
</style>
