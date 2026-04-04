<template>
  <div>
    <h2 class="page-title">投递复核</h2>
    <div class="card" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>学生</th><th>岗位</th><th>公司</th><th>AI建议</th><th>匹配度</th><th>当前状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="a in list" :key="a.id">
            <td>{{ a.student_name }}</td>
            <td>{{ a.job_title }}</td>
            <td>{{ a.job_company }}</td>
            <td>{{ a.ai_suggestion }}</td>
            <td>{{ a.ai_match_score }}</td>
            <td><span class="badge badge-warning">{{ a.final_status }}</span></td>
            <td class="actions">
              <button class="btn-primary" @click="review(a.id, 'pass')">通过</button>
              <button class="btn-danger" @click="review(a.id, 'reject')">不通过</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>
      <p>暂无待复核投递</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
onMounted(() => load())
async function load() { list.value = await request.get('/api/applications/review') }
async function review(id, action) {
  await request.post(`/api/applications/${id}/review`, { action })
  load()
}
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.empty { color: #64748b; text-align: center; padding: 3rem; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
</style>
