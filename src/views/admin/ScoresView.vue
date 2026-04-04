<template>
  <div>
    <h2>成绩总览</h2>
    <table>
      <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th><th>AI评语</th></tr></thead>
      <tbody>
        <tr v-for="s in scores" :key="s.student_id">
          <td>{{ s.real_name || s.username }}</td>
          <td>{{ s.resume_score }}</td>
          <td>{{ s.interview_avg_score }}</td>
          <td>{{ s.final_score }}</td>
          <td><pre>{{ s.ai_feedback }}</pre></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
onMounted(async () => { scores.value = await request.get('/api/scores') })
</script>

<style scoped>
pre { white-space: pre-wrap; max-width: 400px; }
</style>
