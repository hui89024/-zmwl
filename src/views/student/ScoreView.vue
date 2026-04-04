<template>
  <div>
    <h2 class="page-title">我的综合成绩</h2>
    <div class="score-grid" v-if="score">
      <div class="card score-big">
        <div class="label">综合成绩</div>
        <div class="value">{{ score.final_score }}</div>
      </div>
      <div class="card score-small">
        <div class="label">简历评分</div>
        <div class="value">{{ score.resume_score }}</div>
      </div>
      <div class="card score-small">
        <div class="label">面试平均分</div>
        <div class="value">{{ score.interview_avg_score }}</div>
      </div>
    </div>
    <div class="card feedback-card" v-if="score?.ai_feedback">
      <h4>AI 评语</h4>
      <pre>{{ score.ai_feedback }}</pre>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.score-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.2rem; margin-bottom: 1.5rem; }
.score-big { text-align: center; }
.score-big .label { color: #64748b; font-size: 0.9rem; margin-bottom: 0.5rem; }
.score-big .value { font-size: 3rem; font-weight: 800; color: rgb(16, 137, 211); }
.score-small { text-align: center; }
.score-small .label { color: #64748b; font-size: 0.9rem; margin-bottom: 0.5rem; }
.score-small .value { font-size: 2rem; font-weight: 700; color: #334155; }
.feedback-card h4 { margin-bottom: 0.75rem; color: #1a1a2e; }
.feedback-card pre { white-space: pre-wrap; background: #f8fafc; padding: 1rem; border-radius: 12px; color: #334155; line-height: 1.6; }
@media (max-width: 768px) {
  .score-grid { grid-template-columns: 1fr; }
}
</style>
