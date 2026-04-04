<template>
  <div>
    <h2 class="page-title">成绩总览</h2>
    <div class="card" v-if="scores.length">
      <table class="data-table">
        <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th><th>AI评语</th></tr></thead>
        <tbody>
          <tr v-for="s in scores" :key="s.student_id">
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ s.resume_score }}</td>
            <td>{{ s.interview_avg_score }}</td>
            <td><strong>{{ s.final_score }}</strong></td>
            <td><pre>{{ s.ai_feedback }}</pre></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>
      <p>暂无成绩记录</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
onMounted(async () => { scores.value = await request.get('/api/scores') })
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.empty { color: #64748b; text-align: center; padding: 3rem; }
pre { white-space: pre-wrap; max-width: 400px; color: #334155; }
</style>
