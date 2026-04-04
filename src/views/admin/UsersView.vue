<template>
  <div>
    <h2 class="page-title">用户管理</h2>
    <div class="card form-card">
      <h4>创建用户</h4>
      <form class="form-grid" @submit.prevent="createUser">
        <input class="input" v-model="newUser.username" placeholder="用户名" required />
        <input class="input" v-model="newUser.password" type="password" placeholder="初始密码" required />
        <input class="input" v-model="newUser.real_name" placeholder="真实姓名" />
        <select class="input" v-model="newUser.role" required>
          <option value="student">学生</option>
          <option value="teacher">教师</option>
        </select>
        <div class="form-actions full">
          <button class="btn-primary" type="submit">创建</button>
        </div>
      </form>
    </div>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>用户名</th><th>姓名</th><th>角色</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="u in users" :key="u.id">
            <td>{{ u.username }}</td>
            <td>{{ u.real_name }}</td>
            <td><span class="badge" :class="u.role === 'teacher' ? 'badge-info' : 'badge-success'">{{ u.role }}</span></td>
            <td class="actions">
              <button class="btn-secondary" @click="resetPwd(u.id)">重置密码</button>
              <button class="btn-danger" @click="delUser(u.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import request from '../../utils/request.js'

const users = ref([])
const newUser = reactive({ username: '', password: '', real_name: '', role: 'student' })

onMounted(() => load())
async function load() { users.value = await request.get('/api/users') }
async function createUser() {
  await request.post('/api/users', { ...newUser })
  alert('创建成功')
  newUser.username = ''; newUser.password = ''; newUser.real_name = ''
  load()
}
async function resetPwd(id) {
  const pwd = prompt('输入新密码')
  if (!pwd) return
  await request.put(`/api/users/${id}`, { password: pwd })
  alert('已重置')
}
async function delUser(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/users/${id}`)
  load()
}
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.form-card { margin-bottom: 1.5rem; }
.form-card h4 { margin-bottom: 1rem; color: #1a1a2e; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.form-actions { display: flex; gap: 0.8rem; margin-top: 0.5rem; }
.form-actions.full { grid-column: 1 / -1; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
