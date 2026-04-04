<template>
  <div>
    <h2 class="page-title">岗位广场</h2>
    <div class="card filters">
      <input class="input" v-model="category" placeholder="分类筛选" />
      <button class="btn-primary" @click="load">筛选</button>
    </div>
    <div class="job-list">
      <div class="card job-card" v-for="job in jobs" :key="job.id">
        <div class="job-header">
          <h3>{{ job.title }}</h3>
          <span class="company">{{ job.company }}</span>
        </div>
        <div class="job-meta">
          <span>{{ job.location }}</span>
          <span>{{ job.salary_range }}</span>
          <span class="badge badge-info">{{ job.category }}</span>
        </div>
        <p class="job-requirements">要求：{{ job.requirements }}</p>
        <button class="btn-primary" @click="apply(job.id)">投递</button>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.filters { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
.filters .input { width: 260px; }
.job-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 1.2rem; }
.job-card { display: flex; flex-direction: column; gap: 0.6rem; align-items: flex-start; }
.job-header { display: flex; align-items: baseline; gap: 0.6rem; flex-wrap: wrap; }
.job-header h3 { margin: 0; font-size: 1.25rem; font-weight: 700; color: #1a1a2e; }
.company { color: #64748b; font-size: 0.9rem; }
.job-meta { display: flex; gap: 0.8rem; align-items: center; flex-wrap: wrap; font-size: 0.9rem; color: #555; }
.job-requirements { margin: 0; color: #555; font-size: 0.95rem; line-height: 1.5; }
.job-card .btn-primary { margin-top: 0.4rem; }
</style>
