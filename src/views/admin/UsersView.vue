<template>
  <div>
    <h2 class="page-title">用户管理</h2>

    <!-- 工具栏 -->
    <div class="card toolbar">
      <div class="toolbar-left">
        <button class="btn-primary" @click="showCreateModal = true">
          <span>+ 创建用户</span>
        </button>
        <button class="btn-success" @click="exportToExcel">
          <span>📊 导出Excel</span>
        </button>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="card filter-bar">
      <div class="filter-item">
        <label>角色</label>
        <select class="input" v-model="filterRole" @change="handleFilterChange">
          <option value="">全部</option>
          <option value="student">学生</option>
          <option value="teacher">教师</option>
          <option value="interviewer">面试官</option>
          <option value="admin">管理员</option>
        </select>
      </div>
      <div class="filter-item">
        <label>用户名</label>
        <input class="input" v-model="filterUsername" placeholder="搜索用户名" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>姓名</label>
        <input class="input" v-model="filterRealName" placeholder="搜索姓名" @input="handleFilterChange" />
      </div>
      <div class="filter-item">
        <label>密码状态</label>
        <select class="input" v-model="filterPasswordStatus" @change="handleFilterChange">
          <option value="">全部</option>
          <option value="changed">已修改</option>
          <option value="default">默认密码</option>
        </select>
      </div>
      <button class="btn-secondary" @click="resetFilter">重置</button>
    </div>

    <!-- 用户列表 -->
    <div class="card table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th>用户名</th>
            <th>姓名</th>
            <th>角色</th>
            <th>密码状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(u, index) in paginatedUsers" :key="u.id">
            <td class="rank-col">{{ (currentPage - 1) * pageSize + index + 1 }}</td>
            <td>{{ u.username }}</td>
            <td>{{ u.real_name || '-' }}</td>
            <td>
              <span class="status-badge" :class="getRoleClass(u.role)">
                {{ getRoleText(u.role) }}
              </span>
            </td>
            <td>
              <span class="status-badge" :class="u.password_changed ? 'status-success' : 'status-warning'">
                {{ u.password_changed ? '已修改' : '默认密码' }}
              </span>
            </td>
            <td class="actions">
              <button class="btn-secondary btn-xs" @click="openResetPwdModal(u)">重置密码</button>
              <button class="btn-secondary btn-xs" @click="openClearDataModal(u)">清空数据</button>
              <button class="btn-danger btn-xs" @click="openDeleteModal(u)">删除</button>
            </td>
          </tr>
          <tr v-if="paginatedUsers.length === 0">
            <td colspan="6" class="empty-cell">暂无用户数据</td>
          </tr>
        </tbody>
      </table>

      <!-- 分页 -->
      <div class="pagination-bar">
        <div class="pagination-info">
          共 {{ filteredUsers.length }} 条记录
          <select class="input page-size-select" v-model="pageSize" @change="handlePageSizeChange">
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

    <!-- 创建用户弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showCreateModal" class="modal-overlay" @click="closeCreateModal">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>创建用户</h3>
              <button class="modal-close" @click="closeCreateModal">&times;</button>
            </div>
            <form class="modal-body" @submit.prevent="createUser">
              <div class="form-grid">
                <div class="form-item">
                  <label>用户名 <span class="required">*</span></label>
                  <input class="input" v-model="newUser.username" placeholder="请输入用户名" required />
                </div>
                <div class="form-item">
                  <label>初始密码 <span class="required">*</span></label>
                  <input class="input" v-model="newUser.password" placeholder="请输入初始密码" required />
                  <span class="hint">学生用户首次登录需强制修改为8位学号</span>
                </div>
                <div class="form-item">
                  <label>真实姓名</label>
                  <input class="input" v-model="newUser.real_name" placeholder="请输入真实姓名" />
                </div>
                <div class="form-item">
                  <label>角色 <span class="required">*</span></label>
                  <select class="input" v-model="newUser.role" required>
                    <option value="student">学生</option>
                    <option value="teacher">教师</option>
                    <option value="interviewer">面试官</option>
                    <option value="admin">管理员</option>
                  </select>
                </div>
              </div>
            </form>
            <div class="modal-footer">
              <button type="button" class="btn-secondary" @click="closeCreateModal">取消</button>
              <button type="submit" class="btn-primary" :disabled="creating" @click="createUser">
                {{ creating ? '创建中...' : '创建' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 重置密码弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showResetPwdModal" class="modal-overlay" @click="closeResetPwdModal">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>重置密码</h3>
              <button class="modal-close" @click="closeResetPwdModal">&times;</button>
            </div>
            <div class="modal-body">
              <div class="form-item">
                <label>用户</label>
                <div class="user-info">{{ resetPwdUser?.username }} ({{ resetPwdUser?.real_name || resetPwdUser?.role }})</div>
              </div>
              <div class="form-item">
                <label>新密码 <span class="required">*</span></label>
                <input class="input" v-model="resetPwdForm.password" type="text" placeholder="请输入新密码" />
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-secondary" @click="closeResetPwdModal">取消</button>
              <button type="button" class="btn-primary" :disabled="resettingPwd" @click="confirmResetPwd">
                {{ resettingPwd ? '重置中...' : '确认重置' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 清空数据确认弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showClearDataModal" class="modal-overlay" @click="closeClearDataModal">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>清空用户数据</h3>
              <button class="modal-close" @click="closeClearDataModal">&times;</button>
            </div>
            <div class="modal-body">
              <div class="confirm-content">
                <p class="confirm-title">确定清空用户 "{{ clearDataUser?.username }}"({{ clearDataUser?.real_name || clearDataUser?.role }}) 的所有数据吗？</p>
                <div class="data-types">
                  <p class="data-types-title">将清空以下内容：</p>
                  <ul>
                    <li v-for="type in clearDataTypes" :key="type">{{ type }}</li>
                  </ul>
                </div>
                <p class="confirm-hint">账号和密码将保留，用户可以正常登录。</p>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-secondary" @click="closeClearDataModal">取消</button>
              <button type="button" class="btn-danger" :disabled="clearingData" @click="confirmClearData">
                {{ clearingData ? '清空中...' : '确认清空' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 删除用户确认弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showDeleteModal" class="modal-overlay" @click="closeDeleteModal">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>删除用户</h3>
              <button class="modal-close" @click="closeDeleteModal">&times;</button>
            </div>
            <div class="modal-body">
              <div class="confirm-content">
                <p class="confirm-title">确定删除用户 "{{ deleteUser?.username }}" 吗？</p>
                <p class="confirm-hint warning">此操作不可恢复，用户的所有数据将被永久删除。</p>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn-secondary" @click="closeDeleteModal">取消</button>
              <button type="button" class="btn-danger" :disabled="deletingUser" @click="confirmDeleteUser">
                {{ deletingUser ? '删除中...' : '确认删除' }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive, computed, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const users = ref([])
const showCreateModal = ref(false)
const creating = ref(false)
const newUser = reactive({ username: '', password: '', real_name: '', role: 'student' })

// 重置密码相关
const showResetPwdModal = ref(false)
const resettingPwd = ref(false)
const resetPwdUser = ref(null)
const resetPwdForm = reactive({ password: '' })

// 清空数据相关
const showClearDataModal = ref(false)
const clearingData = ref(false)
const clearDataUser = ref(null)
const clearDataTypes = computed(() => {
  if (!clearDataUser.value) return []
  if (clearDataUser.value.role === 'student') {
    return ['简历', '投递记录', '面试记录', '成绩记录']
  } else if (clearDataUser.value.role === 'teacher') {
    return ['面试记录', '评分记录']
  }
  return []
})

// 删除用户相关
const showDeleteModal = ref(false)
const deletingUser = ref(false)
const deleteUser = ref(null)

// 筛选条件
const filterRole = ref('')
const filterUsername = ref('')
const filterRealName = ref('')
const filterPasswordStatus = ref('')

// 分页
const currentPage = ref(1)
const pageSize = ref(20)

onMounted(() => load())
async function load() {
  users.value = await request.get('/api/users')
}

// 筛选后的用户列表
const filteredUsers = computed(() => {
  return users.value.filter(u => {
    // 角色筛选
    if (filterRole.value && u.role !== filterRole.value) return false
    // 用户名筛选
    if (filterUsername.value && !u.username.toLowerCase().includes(filterUsername.value.toLowerCase())) return false
    // 姓名筛选
    if (filterRealName.value && !(u.real_name || '').toLowerCase().includes(filterRealName.value.toLowerCase())) return false
    // 密码状态筛选
    if (filterPasswordStatus.value === 'changed' && !u.password_changed) return false
    if (filterPasswordStatus.value === 'default' && u.password_changed) return false
    return true
  })
})

// 分页后的用户列表
const paginatedUsers = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredUsers.value.slice(start, end)
})

// 总页数
const totalPages = computed(() => {
  return Math.ceil(filteredUsers.value.length / pageSize.value) || 1
})

function handleFilterChange() {
  currentPage.value = 1
}

function handlePageSizeChange() {
  currentPage.value = 1
}

function resetFilter() {
  filterRole.value = ''
  filterUsername.value = ''
  filterRealName.value = ''
  filterPasswordStatus.value = ''
  currentPage.value = 1
}

function getRoleClass(role) {
  switch (role) {
    case 'teacher': return 'status-info'
    case 'interviewer': return 'status-purple'
    case 'student': return 'status-success'
    default: return ''
  }
}

function getRoleText(role) {
  switch (role) {
    case 'teacher': return '教师'
    case 'interviewer': return '面试官'
    case 'admin': return '管理员'
    default: return '学生'
  }
}

function closeCreateModal() {
  showCreateModal.value = false
  newUser.username = ''
  newUser.password = ''
  newUser.real_name = ''
  newUser.role = 'student'
  creating.value = false
}

async function createUser() {
  if (!newUser.username || !newUser.password) {
    await proxy.$alert('请填写用户名和密码')
    return
  }

  creating.value = true
  try {
    await request.post('/api/users', { ...newUser })
    closeCreateModal()
    load()
    await proxy.$alert('创建成功')
  } catch (error) {
    const msg = error.response?.data?.message || error.message || '创建失败'
    await proxy.$alert(msg)
  } finally {
    creating.value = false
  }
}

// 重置密码
function openResetPwdModal(user) {
  resetPwdUser.value = user
  resetPwdForm.password = ''
  showResetPwdModal.value = true
}

function closeResetPwdModal() {
  showResetPwdModal.value = false
  resetPwdUser.value = null
  resetPwdForm.password = ''
  resettingPwd.value = false
}

async function confirmResetPwd() {
  if (!resetPwdForm.password) {
    await proxy.$alert('请输入新密码')
    return
  }

  resettingPwd.value = true
  try {
    await request.put(`/api/users/${resetPwdUser.value.id}`, { password: resetPwdForm.password })
    closeResetPwdModal()
    await proxy.$alert('密码已重置')
    load()
  } catch (error) {
    await proxy.$alert(error.response?.data?.message || '重置失败')
  } finally {
    resettingPwd.value = false
  }
}

// 清空数据
function openClearDataModal(user) {
  clearDataUser.value = user
  showClearDataModal.value = true
}

function closeClearDataModal() {
  showClearDataModal.value = false
  clearDataUser.value = null
  clearingData.value = false
}

async function confirmClearData() {
  if (!clearDataUser.value) return

  clearingData.value = true
  try {
    await request.post(`/api/users/${clearDataUser.value.id}/clear-data`)
    closeClearDataModal()
    await proxy.$alert('数据已清空')
    load()
  } catch (error) {
    console.error('清空数据失败:', error)
    const errorMsg = error.response?.data?.message || error.message || '清空数据失败'
    await proxy.$alert(`清空数据失败: ${errorMsg}`)
  } finally {
    clearingData.value = false
  }
}

// 删除用户
function openDeleteModal(user) {
  // 如果要删除的是管理员，检查是否还有其他管理员
  if (user.role === 'admin') {
    const adminCount = users.value.filter(u => u.role === 'admin').length
    if (adminCount <= 1) {
      proxy.$alert('系统必须保留至少一位管理员，无法删除最后一位管理员')
      return
    }
  }
  deleteUser.value = user
  showDeleteModal.value = true
}

function closeDeleteModal() {
  showDeleteModal.value = false
  deleteUser.value = null
  deletingUser.value = false
}

async function confirmDeleteUser() {
  if (!deleteUser.value) return

  deletingUser.value = true
  try {
    await request.delete(`/api/users/${deleteUser.value.id}`)
    closeDeleteModal()
    load()
  } catch (error) {
    await proxy.$alert(error.response?.data?.message || '删除失败')
  } finally {
    deletingUser.value = false
  }
}

// 导出Excel
function exportToExcel() {
  const headers = ['序号', '用户名', '密码', '姓名', '角色', '密码状态']
  const rows = filteredUsers.value.map((u, index) => [
    index + 1,
    u.username,
    u.initial_password || '-',
    u.real_name || '-',
    getRoleText(u.role),
    u.password_changed ? '已修改' : '默认密码'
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
  link.download = `用户列表_${timestamp}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}
</script>

<style scoped>
/* 状态徽章 */
.status-badge {
  display: inline-block;
  padding: 2px 8px;
  font-size: 12px;
  border-radius: 2px;
}

.status-success {
  background: #e8f5e9;
  color: #2e7d32;
  border: 1px solid #a5d6a7;
}

.status-info {
  background: #e3f2fd;
  color: #1565c0;
  border: 1px solid #90caf9;
}

.status-warning {
  background: #fff3e0;
  color: #ef6c00;
  border: 1px solid #ffcc80;
}

.status-purple {
  background: #f3e5f5;
  color: #7b1fa2;
  border: 1px solid #ce93d8;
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

/* 表单样式 */
.form-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 15px;
}

.form-item {
  display: flex;
  flex-direction: column;
}

.form-item label {
  font-size: 13px;
  color: #666;
  margin-bottom: 5px;
}

.form-item .required {
  color: #ff5722;
}

.form-item .hint {
  font-size: 12px;
  color: #999;
  margin-top: 3px;
}

.user-info {
  font-size: 14px;
  color: #333;
  padding: 8px 0;
  font-weight: 500;
}

/* 确认弹窗内容样式 */
.confirm-content {
  padding: 10px 0;
}

.confirm-title {
  font-size: 14px;
  color: #333;
  margin-bottom: 15px;
  line-height: 1.5;
}

.data-types {
  background: #f5f5f5;
  padding: 12px 15px;
  border-radius: 4px;
  margin-bottom: 15px;
}

.data-types-title {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.data-types ul {
  margin: 0;
  padding-left: 20px;
}

.data-types li {
  font-size: 13px;
  color: #333;
  margin-bottom: 5px;
}

.confirm-hint {
  font-size: 12px;
  color: #666;
  margin-top: 10px;
}

.confirm-hint.warning {
  color: #ff5722;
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
