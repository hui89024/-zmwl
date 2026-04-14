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
            <strong class="job-title-link" @click="openJobDetail(item.job_id)">{{ item.job_title }}</strong>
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

    <!-- 岗位详情弹窗 -->
    <Teleport to="body">
      <Transition name="detail-modal">
        <div v-if="showJobDetailModal" class="detail-overlay" @click="closeJobDetail">
          <div class="detail-modal" @click.stop>
            <div class="detail-header-decoration">
              <div class="header-glow"></div>
              <div class="header-pattern"></div>
            </div>
            <button class="detail-close-btn" @click="closeJobDetail">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
            <div class="detail-content" v-if="selectedJobDetail">
              <div class="detail-header-row">
                <div class="detail-logo-section">
                  <img src="/logo.png" alt="系统Logo" class="detail-logo" />
                </div>
                <div class="detail-title-section">
                  <h3 class="detail-job-title">{{ selectedJobDetail.title }}</h3>
                  <div class="detail-job-salary">{{ selectedJobDetail.salary_range || '薪资面议' }}</div>
                </div>
              </div>
              <div class="detail-company-section">
                <div class="company-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5" />
                  </svg>
                </div>
                <div class="company-info">
                  <div class="company-name-large">{{ selectedJobDetail.company }}</div>
                  <div class="company-location" v-if="selectedJobDetail.location">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {{ selectedJobDetail.location }}
                  </div>
                  <div class="company-simulation-hint">⚠️ 岗位为模拟岗位</div>
                </div>
              </div>
              <div class="detail-tags-section">
                <div class="detail-tag" v-if="selectedJobDetail.experience_required">
                  <span class="tag-label">经验要求</span>
                  <span class="tag-value">{{ selectedJobDetail.experience_required }}</span>
                </div>
                <div class="detail-tag" v-if="selectedJobDetail.education_required">
                  <span class="tag-label">学历要求</span>
                  <span class="tag-value">{{ selectedJobDetail.education_required }}</span>
                </div>
                <div class="detail-tag">
                  <span class="tag-label">招聘人数</span>
                  <span class="tag-value">{{ selectedJobDetail.headcount || 1 }}人</span>
                </div>
                <div class="detail-tag">
                  <span class="tag-label">已投递</span>
                  <span class="tag-value" :class="{ 'tag-value-full': selectedJobDetail.applied_count >= selectedJobDetail.headcount }">
                    {{ selectedJobDetail.applied_count || 0 }}/{{ selectedJobDetail.headcount || 1 }}
                  </span>
                </div>
              </div>
              <div class="detail-description-section" v-if="selectedJobDetail.description">
                <h4 class="section-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  岗位描述
                </h4>
                <div class="description-content">{{ selectedJobDetail.description }}</div>
              </div>
              <div class="detail-requirements-section" v-if="selectedJobDetail.requirements">
                <h4 class="section-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                  任职要求
                </h4>
                <div class="requirements-content">{{ selectedJobDetail.requirements }}</div>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const loading = ref(true)
const interviews = ref([])
const showJobDetailModal = ref(false)
const selectedJobDetail = ref(null)

async function openJobDetail(jobId) {
  try {
    const jobs = await request.get('/api/jobs')
    const job = jobs.find(j => j.id === jobId)
    if (job) {
      selectedJobDetail.value = job
      showJobDetailModal.value = true
    }
  } catch (err) {
    console.error('获取岗位详情失败:', err)
  }
}

function closeJobDetail() {
  showJobDetailModal.value = false
  setTimeout(() => {
    selectedJobDetail.value = null
  }, 300)
}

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

/* 岗位名称可点击样式 */
.job-title-link {
  cursor: pointer;
  color: #3b82f6;
  transition: color 0.2s;
}

.job-title-link:hover {
  color: #1d4ed8;
  text-decoration: underline;
}

/* ==================== 岗位详情弹窗样式 ==================== */
.detail-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.detail-modal {
  background: white;
  border-radius: 16px;
  max-width: 560px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

.detail-header-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 80px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px 16px 0 0;
  overflow: hidden;
}

.header-glow {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 60%);
}

.header-pattern {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: repeating-linear-gradient(
    45deg,
    transparent,
    transparent 10px,
    rgba(255,255,255,0.03) 10px,
    rgba(255,255,255,0.03) 20px
  );
}

.detail-close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s;
  z-index: 10;
}

.detail-close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.detail-close-btn svg {
  width: 18px;
  height: 18px;
  color: white;
}

.detail-content {
  padding: 1.5rem;
  position: relative;
}

.detail-header-row {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  margin-bottom: 1.5rem;
}

.detail-logo-section {
  flex-shrink: 0;
}

.detail-logo {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  object-fit: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.detail-title-section {
  flex: 1;
}

.detail-job-title {
  font-size: 1.35rem;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0 0 0.25rem;
}

.detail-job-salary {
  font-size: 1.1rem;
  font-weight: 600;
  color: #f59e0b;
}

.detail-company-section {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  background: #f8fafc;
  padding: 1rem;
  border-radius: 12px;
  margin-bottom: 1.25rem;
}

.company-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.company-icon svg {
  width: 22px;
  height: 22px;
  color: white;
}

.company-info {
  flex: 1;
}

.company-name-large {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a2e;
  margin-bottom: 0.25rem;
}

.company-location {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: #64748b;
  font-size: 0.875rem;
}

.company-location svg {
  width: 14px;
  height: 14px;
}

.company-simulation-hint {
  color: #f59e0b;
  font-size: 0.8rem;
  font-weight: 500;
}

.detail-tags-section {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.detail-tag {
  background: #f1f5f9;
  padding: 0.75rem;
  border-radius: 10px;
  text-align: center;
}

.tag-label {
  display: block;
  font-size: 0.75rem;
  color: #64748b;
  margin-bottom: 0.25rem;
}

.tag-value {
  font-size: 0.95rem;
  font-weight: 600;
  color: #1a1a2e;
}

.tag-value-full {
  color: #ef4444;
}

.detail-description-section,
.detail-requirements-section {
  margin-bottom: 1.25rem;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 0.75rem;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid #e2e8f0;
}

.section-title svg {
  width: 18px;
  height: 18px;
  color: #667eea;
}

.description-content,
.requirements-content {
  color: #475569;
  font-size: 0.9rem;
  line-height: 1.7;
  white-space: pre-wrap;
}

/* 弹窗动画 */
.detail-modal-enter-active,
.detail-modal-leave-active {
  transition: all 0.3s ease;
}

.detail-modal-enter-from,
.detail-modal-leave-to {
  opacity: 0;
}

.detail-modal-enter-from .detail-modal,
.detail-modal-leave-to .detail-modal {
  transform: scale(0.95) translateY(20px);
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
