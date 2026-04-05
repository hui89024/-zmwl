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
    <div class="card">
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
                {{ u.role === 'teacher' ? '教师' : u.role === 'admin' ? '管理员' : '学生' }}
              </span>
            </td>
            <td>
              <span class="status-badge" :class="u.password_changed ? 'status-success' : 'status-warning'">
                {{ u.password_changed ? '已修改' : '默认密码' }}
              </span>
            </td>
            <td class="actions">
              <button class="btn-secondary btn-xs" @click="resetPwd(u.id)">重置密码</button>
              <button class="btn-danger btn-xs" @click="delUser(u.id)">删除</button>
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
  </div>
</template>

<script setup>
import { ref, onMounted, reactive, computed } from 'vue'
import request from '../../utils/request.js'

const users = ref([])
const showCreateModal = ref(false)
const creating = ref(false)
const newUser = reactive({ username: '', password: '', real_name: '', role: 'student' })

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
    case 'student': return 'status-success'
    default: return ''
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
    alert('请填写用户名和密码')
    return
  }

  creating.value = true
  try {
    await request.post('/api/users', { ...newUser })
    closeCreateModal()
    load()
    alert('创建成功')
  } catch (error) {
    const msg = error.response?.data?.message || error.message || '创建失败'
    alert(msg)
  } finally {
    creating.value = false
  }
}

async function resetPwd(id) {
  const pwd = prompt('请输入新密码')
  if (!pwd) return
  try {
    await request.put(`/api/users/${id}`, { password: pwd })
    alert('密码已重置')
    load()
  } catch (error) {
    alert(error.response?.data?.message || '重置失败')
  }
}

async function delUser(id) {
  if (!confirm('确定删除该用户吗？')) return
  try {
    await request.delete(`/api/users/${id}`)
    load()
  } catch (error) {
    alert(error.response?.data?.message || '删除失败')
  }
}

// 导出Excel
function exportToExcel() {
  const headers = ['序号', '用户名', '密码', '姓名', '角色', '专业', '擅长技能', '手机号码', '邮箱', '毕业学校', '密码状态']
  const rows = filteredUsers.value.map((u, index) => [
    index + 1,
    u.username,
    u.initial_password || '-',
    u.real_name || '-',
    u.role === 'teacher' ? '教师' : u.role === 'admin' ? '管理员' : '学生',
    u.major || '-',
    u.skills || '-',
    u.phone || '-',
    u.email || '-',
    u.school || '-',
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
.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  margin-bottom: 15px;
}

/* 工具栏 */
.toolbar {
  margin-bottom: 15px;
  padding: 15px;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  background: #fff;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.toolbar-left {
  display: flex;
  gap: 10px;
}

/* 筛选栏 */
.filter-bar {
  margin-bottom: 15px;
  padding: 15px;
  display: flex;
  gap: 15px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.filter-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.filter-item label {
  font-size: 12px;
  color: #666;
}

.filter-item .input {
  width: 150px;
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

/* 序号列 */
.rank-col {
  width: 50px;
  text-align: center;
}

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

/* 按钮样式 - layui风格 */
.btn-primary {
  padding: 0 20px;
  height: 36px;
  line-height: 36px;
  font-size: 14px;
  color: #fff;
  background: #1e9fff;
  border: 1px solid #1e9fff;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.8;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-success {
  padding: 0 20px;
  height: 36px;
  line-height: 36px;
  font-size: 14px;
  color: #fff;
  background: #5fb878;
  border: 1px solid #5fb878;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.btn-success:hover {
  opacity: 0.8;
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

.btn-danger {
  padding: 0 15px;
  height: 32px;
  line-height: 32px;
  font-size: 13px;
  color: #fff;
  background: #ff5722;
  border: 1px solid #ff5722;
  border-radius: 2px;
  cursor: pointer;
  transition: opacity 0.1s;
}

.btn-danger:hover {
  opacity: 0.8;
}

.btn-xs {
  padding: 0 8px;
  height: 24px;
  line-height: 24px;
  font-size: 12px;
}

/* 分页栏 */
.pagination-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border-top: 1px solid #e6e6e6;
}

.pagination-info {
  display: flex;
  align-items: center;
  gap: 15px;
  font-size: 13px;
  color: #666;
}

.page-size-select {
  width: 100px !important;
  height: 32px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-page {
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

.btn-page:hover:not(:disabled) {
  border-color: #1e9fff;
  color: #1e9fff;
}

.btn-page:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-info {
  font-size: 13px;
  color: #666;
}

/* 空数据 */
.empty-cell {
  text-align: center;
  color: #999;
  padding: 40px 15px;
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

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 20px;
  border-top: 1px solid #f0f0f0;
  flex-shrink: 0;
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

.input {
  padding: 8px 12px;
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  font-size: 14px;
  transition: border-color 0.2s;
}

.input:focus {
  outline: none;
  border-color: #009688;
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