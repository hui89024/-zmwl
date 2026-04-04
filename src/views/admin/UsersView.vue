<template>
  <div>
    <h2>用户管理</h2>
    <form @submit.prevent="createUser">
      <input v-model="newUser.username" placeholder="用户名" required />
      <input v-model="newUser.password" placeholder="初始密码" required />
      <input v-model="newUser.real_name" placeholder="真实姓名" />
      <select v-model="newUser.role" required>
        <option value="student">学生</option>
        <option value="teacher">教师</option>
      </select>
      <button type="submit">创建</button>
    </form>
    <table>
      <thead><tr><th>用户名</th><th>姓名</th><th>角色</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="u in users" :key="u.id">
          <td>{{ u.username }}</td>
          <td>{{ u.real_name }}</td>
          <td>{{ u.role }}</td>
          <td>
            <button @click="resetPwd(u.id)">重置密码</button>
            <button @click="delUser(u.id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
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
form input, form select { display: block; margin: 0.3rem 0; padding: 0.4rem; width: 300px; }
</style>
