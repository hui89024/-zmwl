<template>
  <div>
    <h2>我的综合成绩</h2>
    <div class="score-card" v-if="score">
      <p>简历评分：{{ score.resume_score }}</p>
      <p>面试平均分：{{ score.interview_avg_score }}</p>
      <p>综合成绩：{{ score.final_score }}</p>
      <div class="feedback" v-if="score.ai_feedback">
        <h4>AI 评语</h4>
        <pre>{{ score.ai_feedback }}</pre>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const score = ref(null)
onMounted(async () => { score.value = await request.get('/api/scores/my') })
</script>

<style scoped>
.score-card { background: #fff; padding: 1.5rem; border-radius: 8px; }
pre { white-space: pre-wrap; background: #f0f0f0; padding: 1rem; border-radius: 4px; }
</style>
