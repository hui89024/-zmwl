<template>
  <div>
    <h2 class="page-title">岗位管理</h2>
    <div class="card form-card">
      <h4>{{ editingId ? '编辑岗位' : '创建岗位' }}</h4>
      <form class="form-grid" @submit.prevent="saveJob">
        <input class="input" v-model="form.title" placeholder="岗位名称" required />
        <input class="input" v-model="form.company" placeholder="公司名称" required />
        <input class="input" v-model="form.category" placeholder="分类" />
        <input class="input" v-model="form.location" placeholder="工作地点" />
        <input class="input" v-model="form.salary_range" placeholder="薪资范围" />
        <input class="input" v-model="form.experience_required" placeholder="经验要求" />
        <input class="input" v-model="form.education_required" placeholder="学历要求" />
        <input class="input" v-model.number="form.headcount" type="number" placeholder="招聘人数" />
        <textarea class="input full" v-model="form.description" placeholder="岗位职责" rows="2"></textarea>
        <textarea class="input full" v-model="form.requirements" placeholder="任职要求" rows="2"></textarea>
        <label class="checkbox full">
          <input type="checkbox" v-model="form.is_active" />
          <span>上架</span>
        </label>
        <div class="form-actions full">
          <button class="btn-primary" type="submit">{{ editingId ? '更新' : '创建' }}</button>
          <button class="btn-secondary" type="button" @click="resetForm">取消</button>
        </div>
      </form>
    </div>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>岗位</th><th>公司</th><th>分类</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="j in jobs" :key="j.id">
            <td>{{ j.title }}</td>
            <td>{{ j.company }}</td>
            <td>{{ j.category }}</td>
            <td><span class="badge" :class="j.is_active ? 'badge-success' : 'badge-danger'">{{ j.is_active ? '上架' : '下架' }}</span></td>
            <td class="actions">
              <button class="btn-secondary" @click="edit(j)">编辑</button>
              <button class="btn-danger" @click="del(j.id)">删除</button>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.form-card { margin-bottom: 1.5rem; }
.form-card h4 { margin-bottom: 1rem; color: #1a1a2e; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.form-grid .full { grid-column: 1 / -1; }
.checkbox { display: flex; align-items: center; gap: 0.5rem; font-size: 0.95rem; color: #334155; }
.form-actions { display: flex; gap: 0.8rem; margin-top: 0.5rem; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
