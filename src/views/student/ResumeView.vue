<template>
  <div>
    <h2>我的简历</h2>
    <input type="file" accept=".pdf,.doc,.docx" @change="onFileChange" />
    <button @click="upload" :disabled="!file">上传简历</button>
    <table v-if="list.length">
      <thead><tr><th>文件名</th><th>AI评分</th><th>最终评分</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="r in list" :key="r.id">
          <td>{{ r.file_name }}</td>
          <td>{{ r.auto_score }}</td>
          <td>{{ r.adjusted_score }}</td>
          <td>{{ r.status }}</td>
          <td><button @click="del(r.id)">删除</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
const file = ref(null)

onMounted(() => load())
async function load() { list.value = await request.get('/api/resumes') }
function onFileChange(e) { file.value = e.target.files[0] }
async function upload() {
  if (!file.value) return
  const fd = new FormData()
  fd.append('file', file.value)
  await request.post('/api/resumes', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
  file.value = null
  load()
}
async function del(id) {
  if (!confirm('确定删除？')) return
  await request.delete(`/api/resumes/${id}`)
  load()
}
</script>

<style scoped>
table { width: 100%; border-collapse: collapse; margin-top: 1rem; background: #fff; }
th, td { border: 1px solid #ddd; padding: 0.6rem; text-align: left; }
</style>
