<template>
  <div class="signin-manage">
    <h2 class="page-title">面试签到管理</h2>
    
    <!-- 二维码展示 -->
    <div class="card qr-display-card">
      <div class="qr-section">
        <div class="qr-header">
          <span class="qr-status" :class="qrEnabled ? 'enabled' : 'disabled'">
            {{ qrEnabled ? '已启用' : '已禁用' }}
          </span>
          <button 
            class="btn-toggle" 
            :class="qrEnabled ? 'btn-disable' : 'btn-enable'"
            @click="toggleQR"
            :disabled="toggling"
          >
            {{ qrEnabled ? '禁用二维码' : '启用二维码' }}
          </button>
        </div>
        <div class="qr-wrapper">
          <img :src="qrDataUrl" alt="签到二维码" class="qr-code" v-if="qrDataUrl && qrEnabled" />
          <div class="qr-placeholder" v-else-if="qrEnabled">
            <span>加载中...</span>
          </div>
          <div class="qr-placeholder qr-disabled" v-else>
            <span>二维码已禁用</span>
          </div>
        </div>
        <p class="qr-hint" v-if="qrEnabled">学生扫码即可签到</p>
      </div>
    </div>

    <!-- 签到统计 -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-value">{{ stats.total }}</div>
        <div class="stat-label">今日面试人数</div>
      </div>
      <div class="stat-card stat-success">
        <div class="stat-value">{{ stats.signed_in }}</div>
        <div class="stat-label">已签到</div>
      </div>
      <div class="stat-card stat-warning">
        <div class="stat-value">{{ stats.not_signed }}</div>
        <div class="stat-label">未签到</div>
      </div>
    </div>

    <!-- 签到列表 -->
    <div class="card signin-list-card">
      <div class="card-header">
        <h3>签到情况</h3>
        <div class="header-actions">
          <button class="btn-primary btn-export" @click="exportData">
            📥 导出数据
          </button>
          <button class="btn-secondary" @click="loadStats" :disabled="loading">
            🔄 刷新
          </button>
        </div>
      </div>
      
      <!-- 筛选 -->
      <div class="filter-bar">
        <div class="filter-group">
          <label>签到状态：</label>
          <select v-model="filterStatus" class="filter-select">
            <option value="all">全部</option>
            <option value="signed">已签到</option>
            <option value="not_signed">未签到</option>
          </select>
        </div>
        <div class="filter-info">
          共 {{ filteredList.length }} 条记录
        </div>
      </div>
      
      <!-- 表格（固定高度+滚动） -->
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>学生姓名</th>
              <th>面试岗位</th>
              <th>公司</th>
              <th>面试官</th>
              <th>面试时间</th>
              <th>面试地点</th>
              <th>签到状态</th>
              <th>签到时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in paginatedList" :key="item.id">
              <td>{{ (currentPage - 1) * pageSize + index + 1 }}</td>
              <td>{{ item.real_name || item.username }}</td>
              <td>{{ item.job_title || '-' }}</td>
              <td>{{ item.company || '-' }}</td>
              <td>{{ item.interviewer_name || '-' }}</td>
              <td>{{ formatDateTime(item.interview_time) }}</td>
              <td>{{ item.interview_location || '-' }}</td>
              <td>
                <span :class="['status-badge', item.signed_in ? 'status-signed' : 'status-pending']">
                  {{ item.signed_in ? '已签到' : '未签到' }}
                </span>
              </td>
              <td>{{ item.signed_in_at ? formatTime(item.signed_in_at) : '-' }}</td>
            </tr>
            <tr v-if="filteredList.length === 0">
              <td colspan="9" class="empty-cell">今日暂无面试安排</td>
            </tr>
          </tbody>
        </table>
      </div>
      
      <!-- 分页 -->
      <div class="pagination" v-if="totalPages > 1">
        <button class="page-btn" @click="currentPage = 1" :disabled="currentPage === 1">
          首页
        </button>
        <button class="page-btn" @click="currentPage--" :disabled="currentPage === 1">
          上一页
        </button>
        <span class="page-info">
          第 {{ currentPage }} / {{ totalPages }} 页
        </span>
        <button class="page-btn" @click="currentPage++" :disabled="currentPage === totalPages">
          下一页
        </button>
        <button class="page-btn" @click="currentPage = totalPages" :disabled="currentPage === totalPages">
          末页
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const qrDataUrl = ref('')
const qrEnabled = ref(false)
const toggling = ref(false)
const loading = ref(false)
const stats = ref({
  total: 0,
  signed_in: 0,
  not_signed: 0,
  interviews: []
})

// 筛选和分页
const filterStatus = ref('all')
const currentPage = ref(1)
const pageSize = ref(10)

// 筛选后的列表
const filteredList = computed(() => {
  if (filterStatus.value === 'all') {
    return stats.value.interviews || []
  }
  return (stats.value.interviews || []).filter(item => {
    if (filterStatus.value === 'signed') {
      return item.signed_in === 1
    } else {
      return item.signed_in !== 1
    }
  })
})

// 总页数
const totalPages = computed(() => {
  return Math.max(1, Math.ceil(filteredList.value.length / pageSize.value))
})

// 当前页数据
const paginatedList = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredList.value.slice(start, end)
})

// 重置页码当筛选变化时
const resetPage = () => {
  currentPage.value = 1
}

async function loadStats() {
  loading.value = true
  try {
    const res = await request.get('/api/signin/students')
    stats.value = res
  } catch (error) {
    console.error('获取签到情况失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载签到二维码状态
async function loadQRStatus() {
  try {
    const res = await request.get('/api/signin/status')
    qrEnabled.value = res.enabled
    if (res.enabled && !res.qr_url) {
      // 如果启用但没有二维码，需要获取
      loadQRCode()
    } else if (!res.enabled) {
      qrDataUrl.value = ''
    }
  } catch (error) {
    console.error('获取签到状态失败:', error)
  }
}

// 加载签到二维码
async function loadQRCode() {
  try {
    const res = await request.get('/api/signin/qr')
    qrDataUrl.value = res.qr_url || ''
    qrEnabled.value = res.enabled || false
  } catch (error) {
    console.error('获取二维码失败:', error)
  }
}

// 切换二维码启用状态
async function toggleQR() {
  const newState = !qrEnabled.value
  const action = newState ? '启用' : '禁用'
  
  try {
    const confirmed = await proxy.$confirm(`确定要${action}签到二维码吗？`)
  } catch {
    return
  }
  
  toggling.value = true
  try {
    await request.post('/api/signin/toggle', { enabled: newState })
    qrEnabled.value = newState
    if (newState) {
      // 启用时加载二维码
      await loadQRCode()
    } else {
      qrDataUrl.value = ''
    }
    await proxy.$alert(`${action}成功`, '提示')
  } catch (error) {
    console.error('切换签到状态失败:', error)
    await proxy.$alert('操作失败，请重试', '错误')
  } finally {
    toggling.value = false
  }
}

function formatTime(time) {
  if (!time) return '-'
  const d = new Date(time)
  return d.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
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

// 导出数据
function exportData() {
  const data = filteredList.value
  if (data.length === 0) {
    alert('暂无数据可导出')
    return
  }

  const headers = ['序号', '学生姓名', '面试岗位', '公司', '面试官', '面试时间', '面试地点', '签到状态', '签到时间']
  const rows = data.map((item, index) => [
    index + 1,
    item.real_name || item.username,
    item.job_title || '',
    item.company || '',
    item.interviewer_name || '',
    formatDateTime(item.interview_time),
    item.interview_location || '',
    item.signed_in ? '已签到' : '未签到',
    item.signed_in_at ? formatTime(item.signed_in_at) : ''
  ])

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n')

  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `签到情况_${new Date().toISOString().split('T')[0]}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

// 定时刷新签到情况（不刷新二维码）
let refreshTimer = null

onMounted(() => {
  loadStats()
  loadQRStatus()
  // 每10秒自动刷新签到情况（不刷新二维码）
  refreshTimer = setInterval(() => {
    loadStats()
  }, 10000)
})

onUnmounted(() => {
  if (refreshTimer) {
    clearInterval(refreshTimer)
  }
})
</script>

<style scoped>
.signin-manage {
  padding: 0;
}

.qr-display-card {
  margin-bottom: 1.5rem;
  padding: 1.5rem;
  display: flex;
  justify-content: center;
}

.qr-section {
  text-align: center;
}

.qr-header {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.qr-status {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.875rem;
  font-weight: 500;
}

.qr-status.enabled {
  background: #d1fae5;
  color: #059669;
}

.qr-status.disabled {
  background: #f3f4f6;
  color: #6b7280;
}

.btn-toggle {
  padding: 6px 16px;
  border: none;
  border-radius: 6px;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-toggle:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-enable {
  background: #10b981;
  color: #fff;
}

.btn-enable:hover:not(:disabled) {
  background: #059669;
}

.btn-disable {
  background: #ef4444;
  color: #fff;
}

.btn-disable:hover:not(:disabled) {
  background: #dc2626;
}

.qr-wrapper {
  display: inline-block;
}

.qr-code {
  width: 200px;
  height: 200px;
  border: 8px solid #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-radius: 12px;
  background: #fff;
}

.qr-placeholder {
  width: 200px;
  height: 200px;
  border: 2px dashed #ddd;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  background: #fafafa;
}

.qr-placeholder.qr-disabled {
  border-color: #e5e7eb;
  background: #f9fafb;
  color: #9ca3af;
}

.qr-hint {
  margin: 1rem 0 0.25rem;
  font-size: 1rem;
  color: #666;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.stat-card {
  background: #fff;
  border: 1px solid #e6e6e6;
  border-radius: 8px;
  padding: 1.25rem;
  text-align: center;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
}

.stat-label {
  font-size: 0.875rem;
  color: #666;
  margin-top: 0.25rem;
}

.stat-success .stat-value {
  color: #10b981;
}

.stat-warning .stat-value {
  color: #f59e0b;
}

.signin-list-card {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #eee;
}

.card-header h3 {
  margin: 0;
  font-size: 1rem;
  color: #333;
}

.header-actions {
  display: flex;
  gap: 0.75rem;
}

.btn-export {
  background: #10b981;
}

.btn-export:hover {
  background: #059669;
}

/* 筛选栏 */
.filter-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1.25rem;
  background: #f8fafc;
  border-bottom: 1px solid #eee;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filter-group label {
  font-size: 0.875rem;
  color: #666;
}

.filter-select {
  padding: 0.375rem 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.875rem;
  background: #fff;
}

.filter-info {
  font-size: 0.875rem;
  color: #999;
}

/* 表格容器 */
.table-container {
  max-height: 400px;
  overflow-y: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.data-table thead {
  position: sticky;
  top: 0;
  background: #f8fafc;
  z-index: 1;
}

.data-table th,
.data-table td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
  white-space: nowrap;
}

.data-table th {
  font-weight: 600;
  color: #333;
  font-size: 0.875rem;
}

.data-table td {
  font-size: 0.875rem;
  color: #666;
}

.status-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-signed {
  background: #d1fae5;
  color: #059669;
}

.status-pending {
  background: #fef3c7;
  color: #d97706;
}

.empty-cell {
  text-align: center;
  color: #999;
  padding: 2rem !important;
}

/* 分页 */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  border-top: 1px solid #eee;
}

.page-btn {
  padding: 0.375rem 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: #fff;
  font-size: 0.875rem;
  cursor: pointer;
  transition: all 0.2s;
}

.page-btn:hover:not(:disabled) {
  background: #f0f0f0;
  border-color: #ccc;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  padding: 0 1rem;
  font-size: 0.875rem;
  color: #666;
}

@media (max-width: 768px) {
  .stats-row {
    grid-template-columns: 1fr;
  }
  
  .qr-code {
    width: 160px;
    height: 160px;
  }
  
  .header-actions {
    flex-direction: column;
    gap: 0.5rem;
  }
  
  .filter-bar {
    flex-direction: column;
    gap: 0.5rem;
    align-items: flex-start;
  }
  
  .data-table th,
  .data-table td {
    padding: 0.5rem;
    font-size: 0.75rem;
  }
}
</style>
