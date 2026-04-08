<template>
  <div>
    <h2 class="page-title">我的面试</h2>

    <div v-if="loading" class="loading-state">
      <div class="spinner"></div>
      <p>加载中...</p>
    </div>

    <div v-else-if="interviews.length === 0" class="empty-state">
      <div class="empty-icon">📋</div>
      <h3>暂无面试安排</h3>
      <p>您的简历通过审核后，管理员会为您分配模拟面试官，届时请在此页面查看。</p>
    </div>

    <div v-else class="card-list">
      <div
        v-for="item in interviews"
        :key="item.id"
        class="interview-card"
        :class="{ 'status-completed': item.interview_best_score }"
      >
        <div class="card-header">
          <span class="job-info">
            <strong>{{ item.job_title }}</strong>
            <span class="company">{{ item.job_company || '-' }}</span>
          </span>
          <span class="status-badge" :class="item.interview_best_score ? 'completed' : 'pending'">
            {{ item.interview_best_score ? '已完成' : '等待面试' }}
          </span>
        </div>
        <div class="card-body">
          <div class="info-row">
            <span class="label">学生姓名</span>
            <span class="value">{{ item.student_name || '-' }}</span>
          </div>
          <div class="info-row">
            <span class="label">模拟投递岗位</span>
            <span class="value">{{ item.job_title || '-' }}</span>
          </div>
          <div class="info-row">
            <span class="label">公司</span>
            <span class="value">{{ item.job_company || '-' }}</span>
          </div>
          <div class="info-row">
            <span class="label">模拟面试官</span>
            <span class="value">
              <template v-if="item.interviewer_name">{{ item.interviewer_name }}
                <span class="role-tag" :class="item.interviewer_role === 'interviewer' ? 'tag-interviewer' : 'tag-teacher'">
                  {{ item.interviewer_role === 'interviewer' ? '面试官' : '教师' }}
                </span>
              </template>
              <template v-else>-</template>
            </span>
          </div>
          <div class="info-row">
            <span class="label">匹配度</span>
            <span class="value">
              <span v-if="item.ai_match_score !== null && item.ai_match_score !== undefined" :class="getScoreClass(item.ai_match_score)">
                {{ item.ai_match_score }}分
              </span>
              <span v-else>-</span>
            </span>
          </div>
          <div class="info-row">
            <span class="label">面试时间</span>
            <span class="value">{{ formatDateTime(item.interview_time) || '-' }}</span>
          </div>
          <div class="info-row">
            <span class="label">面试地点</span>
            <span class="value">{{ item.interview_location || '-' }}</span>
          </div>
          <div v-if="item.interview_best_score" class="info-row score-row">
            <span class="label">面试成绩</span>
            <span class="value score-value">{{ Number(item.interview_best_score).toFixed(1) }}分</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const loading = ref(true)
const interviews = ref([])

function getScoreClass(score) {
  if (!score) return ''
  if (score >= 80) return 'score-high'
  if (score >= 60) return 'score-medium'
  return 'score-low'
}

function formatDateTime(dt) {
  if (!dt) return ''
  const d = new Date(dt)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

async function loadInterviewData() {
  loading.value = true
  try {
    const data = await request.get('/api/interviews/my-interview')
    interviews.value = data || []
  } catch (err) {
    console.error('加载面试信息失败:', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadInterviewData()
})
</script>

<style scoped>
.page-title {
  margin: 0 0 1.5rem;
  font-size: 1.5rem;
  color: #1a1a2e;
}

/* 加载状态 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 0;
  color: #94a3b8;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e2e8f0;
  border-top-color: #22d3ee;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 4rem 2rem;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.empty-state h3 {
  color: #475569;
  font-size: 1.25rem;
  margin-bottom: 0.5rem;
}

.empty-state p {
  color: #94a3b8;
  max-width: 400px;
  margin: 0 auto;
  line-height: 1.6;
}

/* 卡片列表 */
.card-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.interview-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8eef4;
  overflow: hidden;
  transition: all 0.2s;
}

.interview-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.interview-card.status-completed {
  border-left: 4px solid #10b981;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-bottom: 1px solid #e2e8f0;
}

.job-info strong {
  color: #1a1a2e;
  font-size: 1.05rem;
}

.company {
  display: inline-block;
  margin-left: 0.75rem;
  color: #64748b;
  font-size: 0.9rem;
  padding: 0.15rem 0.6rem;
  background: #e2e8f0;
  border-radius: 50px;
}

.status-badge {
  padding: 0.35rem 1rem;
  border-radius: 50px;
  font-size: 0.85rem;
  font-weight: 600;
}

.status-badge.completed {
  background: #dcfce7;
  color: #166534;
}

.status-badge.pending {
  background: #fef3c7;
  color: #92400e;
}

.card-body {
  padding: 1rem 1.5rem;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.65rem 0;
  border-bottom: 1px dashed #f1f5f9;
}

.info-row:last-child {
  border-bottom: none;
}

.label {
  color: #64748b;
  font-size: 0.9rem;
  min-width: 100px;
}

.value {
  color: #1a1a2e;
  font-size: 0.95rem;
  font-weight: 500;
  text-align: right;
}

.role-tag {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.15rem 0.55rem;
  border-radius: 4px;
  font-size: 0.78rem;
  font-weight: 600;
}

.tag-interviewer {
  background: #f3e5f5;
  color: #7b1fa2;
}

.tag-teacher {
  background: #e3f2fd;
  color: #1565c0;
}

.score-high {
  color: #16a34a;
  font-weight: 700;
}

.score-medium {
  color: #ea580c;
  font-weight: 600;
}

.score-low {
  color: #dc2626;
  font-weight: 600;
}

.score-row {
  background: #f0fdf4;
  margin: 0.5rem -1.5rem -1rem -1.5rem;
  padding: 0.85rem 1.5rem !important;
  border-bottom: none !important;
  border-top: 1px solid #bbf7d0;
}

.score-value {
  font-size: 1.15rem !important;
  font-weight: 700 !important;
  color: #16a34a !important;
}

@media (max-width: 768px) {
  .card-header {
    flex-direction: column;
    gap: 0.5rem;
    text-align: center;
  }

  .info-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .value {
    text-align: left;
  }
}
</style>
