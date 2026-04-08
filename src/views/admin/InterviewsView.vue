<template>
  <div class="interviews-view">
    <h2 class="page-title">面试分配管理</h2>

    <!-- 工具栏 -->
    <div class="card toolbar">
      <div class="toolbar-left">
        <select class="input filter-select" v-model="filterStatus" @change="fetchAllocations">
          <option value="all">全部</option>
          <option value="unallocated">待分配</option>
          <option value="allocated">已分配</option>
        </select>
        <button class="btn-primary" @click="showBatchDialog = true" :disabled="selectedRows.length === 0">
          批量分配 ({{ selectedRows.length }})
        </button>
        <button class="btn-secondary" @click="showLocationDialog = true">地点配置</button>
      </div>
      <div class="toolbar-right">
        <button class="btn-export" @click="exportData" :disabled="allocations.length === 0">
          导出数据
        </button>
        <button class="btn-secondary" @click="fetchAllocations">刷新</button>
      </div>
    </div>

    <!-- 待分配学生 -->
    <div v-if="filterStatus !== 'allocated'" class="card section-card">
      <div class="card-header">
        <h3>待分配学生 ({{ unallocatedList.length }})</h3>
        <label class="checkbox-label" v-if="unallocatedList.length > 0">
          <input type="checkbox" v-model="selectAllUnallocated" @change="handleSelectAllUnallocated" />
          全选
        </label>
      </div>
      <div class="table-wrapper" v-loading="loading">
        <table class="data-table">
        <thead>
          <tr>
            <th width="50"><input type="checkbox" v-if="filterStatus !== 'allocated'" disabled /></th>
            <th>学生姓名</th>
            <th>投递岗位</th>
            <th>公司</th>
            <th>匹配度</th>
            <th width="150">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in unallocatedList" :key="row.application_id || row.id">
            <td><input type="checkbox" :value="row" v-model="selectedRows" /></td>
            <td>{{ row.real_name || row.username }}</td>
            <td>{{ row.job_title }}</td>
            <td>{{ row.job_company || row.company }}</td>
            <td>
              <span class="score-badge" :class="getScoreClass(row.ai_match_score)">
                {{ row.ai_match_score || '-' }}
              </span>
            </td>
            <td>
              <button class="btn-primary btn-xs" @click="openAssignDialog(row)">分配面试官</button>
            </td>
          </tr>
          <tr v-if="unallocatedList.length === 0">
            <td colspan="6" class="empty-cell">暂无待分配学生</td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>

    <!-- 已分配学生 -->
    <div class="card section-card">
      <div class="card-header">
        <h3>已分配学生 ({{ allocatedList.length }})</h3>
      </div>
      <div class="table-wrapper" v-loading="loading">
        <table class="data-table">
        <thead>
          <tr>
            <th>学生姓名</th>
            <th>投递岗位</th>
            <th>公司</th>
            <th>面试官</th>
            <th>匹配度</th>
            <th>面试时间</th>
            <th>面试地点</th>
            <th>面试成绩</th>
            <th width="200">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in allocatedList" :key="row.application_id || row.id">
            <td>{{ row.real_name || row.username }}</td>
            <td>{{ row.job_title }}</td>
            <td>{{ row.job_company || row.company }}</td>
            <td>{{ row.interview_teacher_name || '-' }}</td>
            <td>
              <span class="score-badge" :class="getScoreClass(row.ai_match_score)">
                {{ row.ai_match_score || '-' }}
              </span>
            </td>
            <td>{{ formatDateTime(row.interview_time) || '-' }}</td>
            <td>{{ row.interview_location || '-' }}</td>
            <td>
              <span v-if="row.interview_best_score" class="score-badge success">
                {{ row.interview_best_score.toFixed(1) }}
              </span>
              <span v-else class="text-muted">待评分</span>
            </td>
            <td>
              <template v-if="!row.interview_best_score">
                <button class="btn-primary btn-xs" @click="openAssignDialog(row)">更换面试官</button>
                <button class="btn-danger btn-xs" @click="cancelAllocation(row)">取消分配</button>
              </template>
              <span v-else class="text-muted">已评分，不可更改</span>
            </td>
          </tr>
          <tr v-if="allocatedList.length === 0">
            <td colspan="9" class="empty-cell">暂无已分配学生</td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>

    <!-- 分配教师对话框 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="assignDialogVisible" class="modal-overlay" @click="assignDialogVisible = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>分配面试官</h3>
              <button class="modal-close" @click="assignDialogVisible = false">&times;</button>
            </div>
            <div class="modal-body" v-if="currentRow">
              <div class="assign-info">
                <p><strong>学生：</strong>{{ currentRow.real_name || currentRow.username }}</p>
                <p><strong>岗位：</strong>{{ currentRow.job_title }} - {{ currentRow.job_company || currentRow.company }}</p>
              </div>
              <div class="form-group">
                <label>选择面试官</label>
                <select class="input" v-model="selectedTeacherId">
                  <option value="">请选择面试官</option>
                  <optgroup label="教师">
                    <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.real_name }}（教师）</option>
                  </optgroup>
                  <optgroup label="面试官">
                    <option v-for="i in interviewers" :key="i.id" :value="i.id">{{ i.real_name }}（面试官）</option>
                  </optgroup>
                </select>
              </div>
              <div class="form-group">
                <label>面试时间</label>
                <input type="datetime-local" class="input" v-model="interviewTime" />
              </div>
              <div class="form-group">
                <label>面试地点</label>
                <select class="input" v-model="interviewLocation">
                  <option value="">请选择地点</option>
                  <option v-for="loc in locations" :key="loc.id" :value="loc.name">{{ loc.name }}</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" @click="assignDialogVisible = false">取消</button>
              <button class="btn-primary" @click="assignTeacher" :disabled="assigning">
                {{ assigning ? '分配中...' : '确认分配' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 批量分配对话框 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showBatchDialog" class="modal-overlay" @click="showBatchDialog = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>批量分配面试官</h3>
              <button class="modal-close" @click="showBatchDialog = false">&times;</button>
            </div>
            <div class="modal-body">
              <div class="batch-info">
                <p>已选择 <strong>{{ selectedRows.length }}</strong> 名待分配学生</p>
                <p class="tip">批量分配将把这些学生分配给同一位面试官</p>
              </div>
              <div class="form-group">
                <label>选择面试官</label>
                <select class="input" v-model="batchTeacherId">
                  <option value="">请选择面试官</option>
                  <optgroup label="教师">
                    <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.real_name }}（教师）</option>
                  </optgroup>
                  <optgroup label="面试官">
                    <option v-for="i in interviewers" :key="i.id" :value="i.id">{{ i.real_name }}（面试官）</option>
                  </optgroup>
                </select>
              </div>
              <div class="form-group">
                <label>面试时间</label>
                <input class="input" type="datetime-local" v-model="batchInterviewTime" placeholder="可选" />
              </div>
              <div class="form-group">
                <label>面试地点</label>
                <select class="input" v-model="batchInterviewLocation">
                  <option value="">请选择地点</option>
                  <option v-for="loc in locations" :key="loc.id" :value="loc.name">{{ loc.name }}</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" @click="showBatchDialog = false">取消</button>
              <button class="btn-primary" @click="batchAssign" :disabled="assigning">
                {{ assigning ? '分配中...' : '确认分配' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 消息提示 -->
    <Teleport to="body">
      <Transition name="toast">
        <div v-if="toast.show" class="toast" :class="toast.type">
          {{ toast.message }}
        </div>
      </Transition>
    </Teleport>

    <!-- 地点配置弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showLocationDialog" class="modal-overlay" @click="showLocationDialog = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>面试地点配置</h3>
              <button class="modal-close" @click="showLocationDialog = false">&times;</button>
            </div>
            <div class="modal-body">
              <div class="location-form">
                <div class="form-group-inline">
                  <input type="text" class="input" v-model="newLocationName" placeholder="输入新地点名称" @keyup.enter="addLocation" />
                  <button class="btn-primary" @click="addLocation" :disabled="!newLocationName.trim()">添加</button>
                </div>
              </div>
              <div class="location-list">
                <div v-for="loc in locations" :key="loc.id" class="location-item">
                  <span>{{ loc.name }}</span>
                  <button class="btn-danger btn-xs" @click="deleteLocation(loc.id)">删除</button>
                </div>
                <div v-if="locations.length === 0" class="empty-cell">暂无配置的地点</div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

const API_BASE = '/api'
const loading = ref(false)
const assigning = ref(false)

// 数据
const allocations = ref([])
const teachers = ref([])
const interviewers = ref([])
const locations = ref([])
const filterStatus = ref('all')
const selectAllUnallocated = ref(false)

// 选中
const selectedRows = ref([])
const currentRow = ref(null)

// 对话框
const assignDialogVisible = ref(false)
const showBatchDialog = ref(false)
const showLocationDialog = ref(false)
const selectedTeacherId = ref('')
const batchTeacherId = ref('')
const interviewTime = ref('')
const interviewLocation = ref('')
const batchInterviewTime = ref('')
const batchInterviewLocation = ref('')
const newLocationName = ref('')

// 消息提示
const toast = ref({ show: false, message: '', type: 'info' })

function showToast(message, type = 'info') {
  toast.value = { show: true, message, type }
  setTimeout(() => {
    toast.value.show = false
  }, 3000)
}

// 计算属性
const unallocatedList = computed(() => {
  if (filterStatus.value === 'allocated') return []
  return allocations.value.filter(a => !a.interview_teacher_id)
})

const allocatedList = computed(() => {
  if (filterStatus.value === 'unallocated') return []
  return allocations.value.filter(a => a.interview_teacher_id)
})

// 获取数据
async function fetchAllocations() {
  loading.value = true
  try {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}/interviews/allocations?status=${filterStatus.value}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('获取数据失败')
    allocations.value = await res.json()
  } catch (err) {
    showToast(err.message, 'error')
  } finally {
    loading.value = false
  }
}

async function fetchTeachers() {
  try {
    const token = localStorage.getItem('token')
    const [teacherRes, interviewerRes] = await Promise.all([
      fetch(`${API_BASE}/users?role=teacher`, { headers: { Authorization: `Bearer ${token}` } }),
      fetch(`${API_BASE}/users?role=interviewer`, { headers: { Authorization: `Bearer ${token}` } })
    ])
    if (!teacherRes.ok) throw new Error('获取教师列表失败')
    if (!interviewerRes.ok) throw new Error('获取面试官列表失败')
    teachers.value = await teacherRes.json()
    interviewers.value = await interviewerRes.json()
  } catch (err) {
    showToast(err.message, 'error')
  }
}

async function fetchLocations() {
  try {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}/interviews/locations`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('获取地点列表失败')
    locations.value = await res.json()
  } catch (err) {
    showToast(err.message, 'error')
  }
}

async function addLocation() {
  if (!newLocationName.value.trim()) return
  try {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}/interviews/locations`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name: newLocationName.value.trim() })
    })
    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.message || '添加失败')
    }
    showToast('添加成功', 'success')
    newLocationName.value = ''
    fetchLocations()
  } catch (err) {
    showToast(err.message, 'error')
  }
}

async function deleteLocation(id) {
  if (!confirm('确定要删除该地点吗？')) return
  try {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}/interviews/locations/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('删除失败')
    showToast('删除成功', 'success')
    fetchLocations()
  } catch (err) {
    showToast(err.message, 'error')
  }
}

function formatDateTime(dt) {
  if (!dt) return ''
  let d
  if (typeof dt === 'string') {
    // 处理 ISO 格式字符串，确保正确解析
    d = new Date(dt.replace(' ', 'T'))
  } else {
    d = new Date(dt)
  }
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

function getScoreClass(score) {
  if (!score) return ''
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'danger'
}

// 选择处理
function handleSelectAllUnallocated(val) {
  if (val) {
    selectedRows.value = [...unallocatedList.value]
  } else {
    selectedRows.value = []
  }
}

// 分配操作
function openAssignDialog(row) {
  currentRow.value = row
  selectedTeacherId.value = row.interview_teacher_id || ''
  // 格式化时间 - 将 UTC 时间转换为本地时间供 datetime-local 显示
  if (row.interview_time) {
    const d = new Date(row.interview_time)
    if (!isNaN(d.getTime())) {
      // 格式化为 YYYY-MM-DDTHH:mm 格式供 datetime-local 使用
      interviewTime.value = d.toISOString().slice(0, 16)
    } else {
      interviewTime.value = ''
    }
  } else {
    interviewTime.value = ''
  }
  interviewLocation.value = row.interview_location || ''
  assignDialogVisible.value = true
}

async function assignTeacher() {
  if (!selectedTeacherId.value) {
    showToast('请选择面试官', 'warning')
    return
  }

  assigning.value = true
  try {
    // 将 datetime-local 时间转换为 UTC ISO 格式
    let interviewTimeUTC = null
    if (interviewTime.value) {
      const localDate = new Date(interviewTime.value)
      interviewTimeUTC = localDate.toISOString()
    }

    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}/interviews/allocations`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        application_id: currentRow.value.application_id || currentRow.value.id,
        teacher_id: parseInt(selectedTeacherId.value),
        interview_time: interviewTimeUTC,
        interview_location: interviewLocation.value || null
      })
    })
    if (!res.ok) {
      const data = await res.json()
      throw new Error(data.message || '分配失败')
    }
    showToast('分配成功', 'success')
    assignDialogVisible.value = false
    fetchAllocations()
  } catch (err) {
    showToast(err.message, 'error')
  } finally {
    assigning.value = false
  }
}

async function cancelAllocation(row) {
  if (!confirm('确定要取消该分配吗？')) return
  
  try {
    const token = localStorage.getItem('token')
    const res = await fetch(`${API_BASE}/interviews/allocations/${row.application_id || row.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) throw new Error('取消分配失败')
    showToast('已取消分配', 'success')
    fetchAllocations()
  } catch (err) {
    showToast(err.message, 'error')
  }
}

async function batchAssign() {
  if (!batchTeacherId.value) {
    showToast('请选择面试官', 'warning')
    return
  }

  if (selectedRows.value.length === 0) {
    showToast('请先选择学生', 'warning')
    return
  }

  assigning.value = true
  try {
    // 将 datetime-local 时间转换为 UTC ISO 格式
    let batchTimeUTC = null
    if (batchInterviewTime.value) {
      const localDate = new Date(batchInterviewTime.value)
      batchTimeUTC = localDate.toISOString()
    }

    const token = localStorage.getItem('token')
    const allocData = selectedRows.value.map(row => ({
      application_id: row.application_id || row.id,
      teacher_id: parseInt(batchTeacherId.value),
      interview_time: batchTimeUTC,
      interview_location: batchInterviewLocation.value || null
    }))

    const res = await fetch(`${API_BASE}/interviews/allocations/batch`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ allocations: allocData })
    })
    if (!res.ok) throw new Error('批量分配失败')
    
    const data = await res.json()
    showToast(data.message || '批量分配成功', 'success')
    showBatchDialog.value = false
    selectedRows.value = []
    selectAllUnallocated.value = false
    batchTeacherId.value = ''
    batchInterviewTime.value = ''
    batchInterviewLocation.value = ''
    fetchAllocations()
  } catch (err) {
    showToast(err.message, 'error')
  } finally {
    assigning.value = false
  }
}

// 导出数据
function exportData() {
  const allData = [...unallocatedList.value, ...allocatedList.value]
  if (allData.length === 0) {
    showToast('暂无数据可导出', 'warning')
    return
  }

  const headers = ['学生姓名', '岗位', '公司', '匹配度', '面试官', '面试时间', '面试地点', '面试成绩', '分配状态']
  const rows = allData.map(row => [
    row.real_name || row.username || '',
    row.job_title || '',
    row.job_company || row.company || '',
    row.ai_match_score || '',
    row.interview_teacher_name || '待分配',
    formatDateTime(row.interview_time) || '',
    row.interview_location || '',
    row.interview_best_score ? row.interview_best_score.toFixed(1) : '待评分',
    row.interview_teacher_id ? '已分配' : '待分配'
  ])

  // 生成 CSV
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n')

  // 添加 BOM 以支持 Excel 打开中文
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `面试分配_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(link.href)

  showToast(`已导出 ${allData.length} 条记录`, 'success')
}

onMounted(() => {
  fetchAllocations()
  fetchTeachers()
  fetchLocations()
})
</script>

<style scoped>
.interviews-view {
  padding: 20px;
}

.page-title {
  margin: 0 0 20px 0;
  font-size: 20px;
  color: #333;
}

.card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  padding: 16px;
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toolbar-left {
  display: flex;
  gap: 12px;
  align-items: center;
}

.toolbar-right {
  display: flex;
  gap: 12px;
  align-items: center;
}

.filter-select {
  width: 120px;
}

.section-card .card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #eee;
}

.section-card .card-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font-size: 14px;
  color: #666;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
}

.table-wrapper {
  max-height: 400px;
  overflow-y: auto;
}

.data-table th,
.data-table td {
  padding: 12px 8px;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.data-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #333;
  font-size: 14px;
  position: sticky;
  top: 0;
  z-index: 1;
}

.data-table td {
  font-size: 14px;
  color: #666;
}

/* 复选框样式 */
.data-table td input[type="checkbox"],
.data-table th input[type="checkbox"] {
  width: 16px;
  height: 16px;
  cursor: pointer;
}

.empty-cell {
  text-align: center;
  color: #999;
  padding: 40px !important;
}

.score-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  min-width: 40px;
  text-align: center;
}

.score-badge.success {
  background: #e8f5e9;
  color: #2e7d32;
}

.score-badge.warning {
  background: #fff3e0;
  color: #e65100;
}

.score-badge.danger {
  background: #ffebee;
  color: #c62828;
}

.text-muted {
  color: #999;
  font-size: 13px;
}

/* 按钮样式 */
.btn-primary,
.btn-secondary,
.btn-danger,
.btn-export {
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}

.btn-primary {
  background: #1e9fff;
  color: #fff;
}

.btn-export {
  background: #67c23a;
  color: #fff;
}

.btn-export:hover:not(:disabled) {
  background: #5aab32;
}

.btn-export:disabled {
  background: #a0d795;
  cursor: not-allowed;
}

.btn-primary:hover:not(:disabled) {
  background: #1a8cdc;
}

.btn-primary:disabled {
  background: #a0cfff;
  cursor: not-allowed;
}

.btn-secondary {
  background: #fff;
  color: #333;
  border: 1px solid #dcdfe6;
}

.btn-secondary:hover {
  border-color: #1e9fff;
  color: #1e9fff;
}

.btn-danger {
  background: #fff;
  color: #f56c6c;
  border: 1px solid #f56c6c;
}

.btn-danger:hover {
  background: #fef0f0;
}

.btn-xs {
  padding: 4px 10px;
  font-size: 12px;
  margin-right: 4px;
}

/* 输入框 */
.input {
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  font-size: 14px;
}

.input:focus {
  outline: none;
  border-color: #1e9fff;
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
  padding: 20px;
}

.modal-container {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  width: 100%;
  max-width: 450px;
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
  font-size: 16px;
  color: #333;
}

.modal-close {
  background: none;
  border: none;
  font-size: 20px;
  color: #999;
  cursor: pointer;
  padding: 0;
}

.modal-close:hover {
  color: #333;
}

.modal-body {
  padding: 20px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px solid #eee;
}

.assign-info {
  margin-bottom: 16px;
}

.assign-info p {
  margin: 8px 0;
  font-size: 14px;
}

.form-group {
  margin-bottom: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  color: #666;
}

.form-group .input {
  width: 100%;
}

.batch-info {
  padding: 12px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 16px;
}

.batch-info .tip {
  color: #909399;
  font-size: 13px;
  margin-top: 8px;
}

.location-form {
  margin-bottom: 16px;
}

.form-group-inline {
  display: flex;
  gap: 8px;
}

.form-group-inline .input {
  flex: 1;
}

.location-list {
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #eee;
  border-radius: 4px;
}

.location-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid #eee;
}

.location-item:last-child {
  border-bottom: none;
}

.location-item span {
  font-size: 14px;
  color: #333;
}

/* Toast 消息 */
.toast {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 4px;
  font-size: 14px;
  z-index: 10000;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.toast.success {
  background: #67c23a;
  color: #fff;
}

.toast.error {
  background: #f56c6c;
  color: #fff;
}

.toast.warning {
  background: #e6a23c;
  color: #fff;
}

.toast.info {
  background: #909399;
  color: #fff;
}

/* 过渡动画 */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-20px);
}

/* 响应式 */
@media (max-width: 768px) {
  .toolbar {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }

  .toolbar-left {
    flex-wrap: wrap;
  }

  .data-table {
    font-size: 12px;
  }

  .data-table th,
  .data-table td {
    padding: 8px 4px;
  }

  .btn-xs {
    padding: 3px 6px;
    font-size: 11px;
    margin-bottom: 2px;
  }
}
</style>
