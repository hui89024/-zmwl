<template>
  <div>
    <h2 class="page-title">我的简历</h2>
    <div class="card upload-section">
      <input ref="fileInput" type="file" accept=".pdf,.doc,.docx" @change="onFileChange" />
      <button class="btn-primary" @click="upload" :disabled="!file">上传简历</button>
    </div>
    <div class="card resume-list" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>文件名</th><th>AI评分</th><th>最终评分</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="r in list" :key="r.id">
            <td>{{ r.file_name }}</td>
            <td><span class="score">{{ r.auto_score }}</span></td>
            <td><span class="score">{{ r.adjusted_score }}</span></td>
            <td><span class="badge" :class="r.status === 'active' ? 'badge-success' : 'badge-info'">{{ r.status }}</span></td>
            <td><button class="btn-danger" @click="removeResume(r.id)">删除</button></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>暂无简历记录</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
const file = ref(null)
const fileInput = ref(null)

onMounted(() => load())
async function load() { list.value = await request.get('/api/resumes') }
function onFileChange(e) { file.value = e.target.files[0] }
async function upload() {
  if (!file.value) return
  const fd = new FormData()
  fd.append('file', file.value)
  await request.post('/api/resumes', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  file.value = null
  if (fileInput.value) fileInput.value.value = ''
  load()
}
async function removeResume(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/resumes/${id}`)
  load()
}
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.upload-section { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
.resume-list { overflow-x: auto; }
.score { font-weight: 700; color: rgb(16, 137, 211); font-size: 1.1rem; }
</style>
