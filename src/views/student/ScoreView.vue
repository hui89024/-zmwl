<template>
  <div>
    <h2 class="page-title">我的综合成绩</h2>
    <div class="score-grid" v-if="score">
      <div class="card score-big">
        <div class="label">综合成绩</div>
        <div class="value">{{ formatScore(score.final_score) }}</div>
      </div>
      <div class="card score-small">
        <div class="label">简历评分</div>
        <div class="value">{{ formatScore(score.resume_score) }}</div>
      </div>
      <div class="card score-small">
        <div class="label">面试成绩</div>
        <div class="value">{{ formatScore(score.interview_avg_score) }}</div>
      </div>
    </div>
    <div class="card formula-card" v-if="score">
      <h4>成绩计算方式</h4>
      <div class="formula-content">
        <div class="formula-item">
          <span class="formula-label">简历评分</span>
          <span class="formula-value">{{ formatScore(score.resume_score) }} × 30% = {{ formatScore(score.resume_score * 0.3) }}</span>
        </div>
        <div class="formula-divider">+</div>
        <div class="formula-item">
          <span class="formula-label">面试成绩</span>
          <span class="formula-value">{{ formatScore(score.interview_avg_score) }} × 70% = {{ formatScore(score.interview_avg_score * 0.7) }}</span>
        </div>
        <div class="formula-divider">=</div>
        <div class="formula-item total">
          <span class="formula-label">综合成绩</span>
          <span class="formula-value">{{ formatScore(score.final_score) }}</span>
        </div>
      </div>
      <div class="formula-note">
        注：面试原始分 = 表达能力(20) + 专业知识(30) + 应变能力(30) + 职业素养(20)，满分100分
      </div>
    </div>

    <div class="card feedback-card" v-if="score">
      <h4>AI 评语</h4>
      <template v-if="score.interview_avg_score > 0">
        <pre>{{ score.ai_feedback || '评语生成中...' }}</pre>
      </template>
      <template v-else>
        <div class="no-feedback">暂无评语，请等待教师面试评分后生成</div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const score = ref(null)
onMounted(async () => { score.value = await request.get('/api/scores/my') })

// 格式化分数，保留两位小数
function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}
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
.no-feedback { color: #94a3b8; padding: 1rem; text-align: center; font-size: 0.95rem; }

/* 成绩计算公式卡片 */
.formula-card { margin-bottom: 1.5rem; }
.formula-card h4 { margin-bottom: 1rem; color: #1a1a2e; }
.formula-content { display: flex; flex-direction: column; gap: 0.75rem; }
.formula-item { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; background: #f8fafc; border-radius: 8px; }
.formula-item.total { background: linear-gradient(135deg, rgb(16, 137, 211) 0%, rgb(12, 103, 158) 100%); color: white; }
.formula-item.total .formula-label { color: rgba(255, 255, 255, 0.9); }
.formula-item.total .formula-value { color: white; font-weight: 700; }
.formula-label { font-size: 0.9rem; color: #64748b; }
.formula-value { font-size: 1rem; font-weight: 600; color: #334155; }
.formula-divider { text-align: center; font-size: 1.2rem; font-weight: 700; color: rgb(16, 137, 211); }
.formula-note { margin-top: 1rem; padding: 0.75rem; background: #eff6ff; border-radius: 8px; font-size: 0.85rem; color: #4b5563; }
@media (max-width: 768px) {
  .score-grid { grid-template-columns: 1fr; }
}
</style>
