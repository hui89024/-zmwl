<template>
  <div>
    <h2 class="page-title">操作日志</h2>

    <!-- 工具栏 -->
    <div class="card toolbar">
      <div class="toolbar-left">
        <button class="btn-success" @click="exportToExcel">
          <span>📊 导出日志</span>
        </button>
        <button class="btn-warning" @click="cleanupLogs">
          <span>🗑️ 清理日志</span>
        </button>
      </div>
      <div class="toolbar-right">
        <span class="log-count">共 {{ total }} 条日志</span>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="card filter-bar">
      <div class="filter-item">
        <label>用户名</label>
        <input class="input" v-model="filterUsername" placeholder="搜索用户名" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>操作类型</label>
        <select class="input" v-model="filterAction" @change="handleFilterChange">
          <option value="">全部</option>
          <option v-for="action in actionList" :key="action" :value="action">{{ action }}</option>
        </select>
      </div>
      <div class="filter-item">
        <label>角色</label>
        <select class="input" v-model="filterRole" @change="handleFilterChange">
          <option value="">全部</option>
          <option value="admin">管理员</option>
          <option value="teacher">教师</option>
          <option value="student">学生</option>
        </select>
      </div>
      <div class="filter-item">
        <label>开始日期</label>
        <input class="input" type="date" v-model="filterStartDate" @change="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>结束日期</label>
        <input class="input" type="date" v-model="filterEndDate" @change="handleFilterChange" />
      </div>
      <button class="btn-secondary" @click="resetFilter">重置</button>
    </div>

    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th>操作时间</th>
            <th>用户名</th>
            <th>角色</th>
            <th>操作类型</th>
            <th>操作对象</th>
            <th>对象名称</th>
            <th>详情</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(log, index) in logs" :key="log.id">
            <td class="rank-col">{{ (currentPage - 1) * pageSize + index + 1 }}</td>
            <td>{{ formatDateTime(log.created_at) }}</td>
            <td>{{ log.username }}</td>
            <td>
              <span class="badge" :class="getRoleBadgeClass(log.role)">
                {{ getRoleText(log.role) }}
              </span>
            </td>
            <td><span class="action-tag">{{ log.action }}</span></td>
            <td>{{ log.target_type || '-' }}</td>
            <td>{{ log.target_name || '-' }}</td>
            <td>
              <span class="details-text" :title="formatDetails(log.details)">
                {{ formatDetails(log.details) }}
              </span>
            </td>
          </tr>
          <tr v-if="logs.length === 0">
            <td colspan="8" class="empty-cell">
              <div class="empty-content">
                <div class="empty-icon">📝</div>
                <div class="empty-title">暂无日志数据</div>
                <div class="empty-desc">
                  系统会自动记录以下操作：<br>
                  <strong>用户管理：</strong>用户登录、添加/修改/删除用户、清空用户数据、修改密码<br>
                  <strong>简历管理：</strong>上传/重新上传/删除简历、修改简历评分<br>
                  <strong>岗位投递：</strong>投递岗位、撤回投递、投递审核通过/拒绝<br>
                  <strong>面试管理：</strong>面试评分、分配面试教师、面试签到、AI生成面试参考/评语<br>
                  <strong>系统配置：</strong>添加/修改/删除岗位、添加/删除面试地点、修改AI配置、修改欢迎语
                </div>
                <div class="empty-hint">执行上述操作后，日志将自动显示在这里</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 分页栏 -->
      <div class="pagination-bar" v-if="total > 0">
        <div class="pagination-info">
          共 {{ total }} 条记录
          <select class="page-size-select" v-model="pageSize" @change="handlePageSizeChange">
            <option :value="10">10条/页</option>
            <option :value="20">20条/页</option>
            <option :value="50">50条/页</option>
            <option :value="100">100条/页</option>
          </select>
        </div>
        <div class="pagination-controls">
          <button class="btn-page" :disabled="currentPage === 1" @click="goToPage(1)">首页</button>
          <button class="btn-page" :disabled="currentPage === 1" @click="currentPage--">上一页</button>
          <span class="page-info">第 {{ currentPage }} / {{ totalPages }} 页</span>
          <button class="btn-page" :disabled="currentPage === totalPages" @click="currentPage++">下一页</button>
          <button class="btn-page" :disabled="currentPage === totalPages" @click="goToPage(totalPages)">末页</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const logs = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const actionList = ref([])

// 筛选条件
const filterUsername = ref('')
const filterAction = ref('')
const filterRole = ref('')
const filterStartDate = ref('')
const filterEndDate = ref('')

const totalPages = computed(() => Math.ceil(total.value / pageSize.value) || 1)

// 监听页码变化
watch(currentPage, () => loadLogs())

onMounted(async () => {
  await Promise.all([loadLogs(), loadActions()])
})

async function loadLogs() {
  try {
    const params = new URLSearchParams()
    params.append('page', currentPage.value)
    params.append('pageSize', pageSize.value)

    if (filterUsername.value) params.append('username', filterUsername.value)
    if (filterAction.value) params.append('action', filterAction.value)
    if (filterRole.value) params.append('role', filterRole.value)
    if (filterStartDate.value) params.append('startDate', filterStartDate.value)
    if (filterEndDate.value) params.append('endDate', filterEndDate.value)

    const res = await request.get(`/api/logs?${params.toString()}`)
    logs.value = res.data || []
    total.value = res.total || 0
  } catch (error) {
    console.error('加载日志失败:', error)
    logs.value = []
    total.value = 0
  }
}

async function loadActions() {
  try {
    const res = await request.get('/api/logs/actions')
    actionList.value = res.actions || []
  } catch (error) {
    console.error('加载操作类型失败:', error)
    actionList.value = []
  }
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function getRoleText(role) {
  const map = { student: '学生', teacher: '教师', admin: '管理员' }
  return map[role] || role
}

function getRoleBadgeClass(role) {
  return {
    'badge badge-danger': role === 'admin',
    'badge badge-warning': role === 'teacher',
    'badge badge-success': role === 'student'
  }
}

function formatDetails(details) {
  if (!details) return '-'
  try {
    const obj = typeof details === 'string' ? JSON.parse(details) : details
    return Object.entries(obj)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ')
  } catch {
    return String(details)
  }
}

function handleFilterChange() {
  currentPage.value = 1
  loadLogs()
}

function handlePageSizeChange() {
  currentPage.value = 1
  loadLogs()
}

function goToPage(page) {
  currentPage.value = page
}

function resetFilter() {
  filterUsername.value = ''
  filterAction.value = ''
  filterRole.value = ''
  filterStartDate.value = ''
  filterEndDate.value = ''
  currentPage.value = 1
  loadLogs()
}

async function cleanupLogs() {
  if (total.value < 50) {
    await proxy.$alert('日志数量不足50条，暂不需要清理')
    return
  }

  if (!confirm(`确定要清理最前面的50条旧日志吗？清理后将保留最新的日志记录。`)) {
    return
  }

  try {
    await request.delete('/api/logs/cleanup')
    await proxy.$alert('日志清理成功！')
    await loadLogs()
  } catch (error) {
    console.error('清理日志失败:', error)
    await proxy.$alert('清理失败: ' + (error.message || '未知错误'))
  }
}

async function exportToExcel() {
  try {
    const params = new URLSearchParams()
    if (filterUsername.value) params.append('username', filterUsername.value)
    if (filterAction.value) params.append('action', filterAction.value)
    if (filterRole.value) params.append('role', filterRole.value)
    if (filterStartDate.value) params.append('startDate', filterStartDate.value)
    if (filterEndDate.value) params.append('endDate', filterEndDate.value)

    const token = localStorage.getItem('token')
    if (!token) {
      await proxy.$alert('请先登录')
      return
    }

    const response = await fetch(`/api/logs/export?${params.toString()}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => '未知错误')
      throw new Error(`导出失败 (${response.status}): ${errorText}`)
    }

    const blob = await response.blob()
    // 从响应头获取文件名，如果没有则使用默认格式
    const contentDisposition = response.headers.get('content-disposition')
    let filename = `操作日志_${new Date().toISOString().slice(0, 10)}.csv`
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch) {
        filename = decodeURIComponent(filenameMatch[1].replace(/['"]/g, ''))
      }
    }

    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('导出失败:', error)
    await proxy.$alert('导出失败: ' + error.message)
  }
}
</script>

<style scoped>
/* LogsView 特有样式 */

/* 操作标签 */
.action-tag {
  display: inline-block;
  padding: 4px 10px;
  font-size: 0.75rem;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  color: #475569;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

/* 详情文字 */
.details-text {
  display: inline-block;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #64748b;
  font-size: 0.85rem;
}

/* 空数据 */
.empty-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 48px;
  opacity: 0.5;
}

.empty-title {
  font-size: 1rem;
  font-weight: 600;
  color: #334155;
}

.empty-desc {
  font-size: 0.85rem;
  color: #64748b;
  line-height: 1.8;
  max-width: 500px;
  text-align: center;
}

.empty-hint {
  font-size: 0.75rem;
  color: #94a3b8;
  background: #f8fafc;
  padding: 8px 16px;
  border-radius: 8px;
  margin-top: 8px;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .details-text {
    max-width: 100px;
  }
}
</style>
