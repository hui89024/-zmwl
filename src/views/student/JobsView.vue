<template>
  <div>
    <h2>岗位广场</h2>
    <div class="filters">
      <input v-model="category" placeholder="分类筛选" />
      <button @click="load">筛选</button>
    </div>
    <div class="job-list">
      <div class="job-card" v-for="job in jobs" :key="job.id">
        <h3>{{ job.title }} <small>{{ job.company }}</small></h3>
        <p>{{ job.location }} | {{ job.salary_range }} | {{ job.category }}</p>
        <p>要求：{{ job.requirements }}</p>
        <button @click="apply(job.id)">投递</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const jobs = ref([])
const category = ref('')

onMounted(() => load())
async function load() {
  const params = {}
  if (category.value) params.category = category.value
  jobs.value = await request.get('/api/jobs', { params })
}
async function apply(jobId) {
  const resumes = await request.get('/api/resumes')
  const active = resumes.find(r => r.status === 'active')
  if (!active) { alert('请先上传简历'); return }
  await request.post('/api/applications', { job_id: jobId, resume_id: active.id })
  alert('投递成功')
  load()
}
</script>

<style scoped>
.filters { margin-bottom: 1rem; }
.job-card { background: #fff; padding: 1rem; margin-bottom: 0.8rem; border-radius: 6px; }
.job-card h3 { margin: 0 0 0.3rem; }
.job-card p { margin: 0.2rem 0; color: #555; }
</style>
