<template>
  <div>
    <h2>岗位管理</h2>
    <form @submit.prevent="saveJob">
      <input v-model="form.title" placeholder="岗位名称" required />
      <input v-model="form.company" placeholder="公司名称" required />
      <input v-model="form.category" placeholder="分类" />
      <input v-model="form.location" placeholder="工作地点" />
      <input v-model="form.salary_range" placeholder="薪资范围" />
      <input v-model="form.experience_required" placeholder="经验要求" />
      <input v-model="form.education_required" placeholder="学历要求" />
      <input v-model.number="form.headcount" type="number" placeholder="招聘人数" />
      <textarea v-model="form.description" placeholder="岗位职责"></textarea>
      <textarea v-model="form.requirements" placeholder="任职要求"></textarea>
      <label><input type="checkbox" v-model="form.is_active" /> 上架</label>
      <button type="submit">{{ editingId ? '更新' : '创建' }}</button>
      <button type="button" @click="resetForm">取消</button>
    </form>
    <table>
      <thead><tr><th>岗位</th><th>公司</th><th>分类</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="j in jobs" :key="j.id">
          <td>{{ j.title }}</td>
          <td>{{ j.company }}</td>
          <td>{{ j.category }}</td>
          <td>{{ j.is_active ? '上架' : '下架' }}</td>
          <td>
            <button @click="edit(j)">编辑</button>
            <button @click="del(j.id)">删除</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue'
import request from '../../utils/request.js'

const jobs = ref([])
const editingId = ref(null)
const form = reactive({ title: '', company: '', category: '', location: '', salary_range: '', experience_required: '', education_required: '', headcount: 1, description: '', requirements: '', is_active: true })

onMounted(() => load())
async function load() { jobs.value = await request.get('/api/jobs') }
function resetForm() {
  editingId.value = null
  Object.assign(form, { title: '', company: '', category: '', location: '', salary_range: '', experience_required: '', education_required: '', headcount: 1, description: '', requirements: '', is_active: true })
}
async function saveJob() {
  const payload = { ...form, is_active: form.is_active ? 1 : 0 }
  if (editingId.value) {
    await request.put(`/api/jobs/${editingId.value}`, payload)
  } else {
    await request.post('/api/jobs', payload)
  }
  resetForm()
  load()
}
function edit(j) {
  editingId.value = j.id
  Object.assign(form, { ...j, is_active: !!j.is_active })
}
async function del(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/jobs/${id}`)
  load()
}
</script>

<style scoped>
form input, form textarea, form select { display: block; margin: 0.3rem 0; padding: 0.4rem; width: 300px; }
</style>
