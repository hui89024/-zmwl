<template>
  <div>
    <h2 class="page-title">用户管理</h2>

    <!-- 工具栏 -->
    <div class="card toolbar">
      <button class="btn-primary" @click="showCreateModal = true">
        <span>+ 创建用户</span>
      </button>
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
          <tr v-for="(u, index) in users" :key="u.id">
            <td class="rank-col">{{ index + 1 }}</td>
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
          <tr v-if="users.length === 0">
            <td colspan="6" class="empty-cell">暂无用户数据</td>
          </tr>
        </tbody>
      </table>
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
import { ref, onMounted, reactive } from 'vue'
import request from '../../utils/request.js'

const users = ref([])
const showCreateModal = ref(false)
const creating = ref(false)
const newUser = reactive({ username: '', password: '', real_name: '', role: 'student' })

onMounted(() => load())
async function load() {
  users.value = await request.get('/api/users')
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
  justify-content: flex-start;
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
