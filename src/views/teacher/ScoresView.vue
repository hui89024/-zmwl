<template>
  <div>
    <h2 class="page-title">学生成绩</h2>
    <div class="card" v-if="scores.length">
      <table class="data-table">
        <thead><tr><th>姓名</th><th>简历分</th><th>面试平均分</th><th>综合成绩</th></tr></thead>
        <tbody>
          <tr v-for="s in scores" :key="s.student_id">
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ s.resume_score }}</td>
            <td>{{ s.interview_avg_score }}</td>
            <td><strong>{{ s.final_score }}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>暂无成绩记录</div>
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
</style>
