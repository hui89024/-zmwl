<template>
  <div>
    <h2 class="page-title">岗位广场</h2>
    <div class="warning-banner">
      <span class="warning-icon">⚠️</span>
      <span class="warning-text">岗位列表内的岗位信息均为模拟信息，切勿带入现实！！</span>
    </div>
    <div class="card filters">
      <input class="input" v-model="category" placeholder="分类筛选" />
      <button class="btn-primary" @click="load">筛选</button>
    </div>
    <div class="jobs-grid">
      <div v-for="job in jobs" :key="job.id" class="job-card">
        <div class="job-card-header">
          <div class="job-title">{{ job.title }}</div>
          <div class="job-salary">{{ job.salary_range || '薪资面议' }}</div>
        </div>

        <div class="job-tags">
          <span v-if="job.experience_required" class="tag">{{ job.experience_required }}</span>
          <span v-if="job.education_required" class="tag">{{ job.education_required }}</span>
          <span v-if="job.location" class="tag">{{ job.location }}</span>
          <span v-if="job.headcount && job.headcount > 1" class="tag">招{{ job.headcount }}人</span>
          <span class="tag" :class="{ 'tag-full': job.applied_count >= job.headcount }">
            已投递 {{ job.applied_count || 0 }}/{{ job.headcount || 1 }}
          </span>
        </div>

        <div class="job-divider"></div>

        <div class="job-card-footer">
          <div class="company-name">{{ job.company }}</div>
          <button
            class="btn-apply-premium"
            :class="{ 'btn-disabled': job.applied_count >= job.headcount }"
            :disabled="job.applied_count >= job.headcount"
            @click="apply(job)"
          >
            <span class="btn-text">{{ job.applied_count >= job.headcount ? '投递已满' : '投递简历' }}</span>
            <svg v-if="job.applied_count < job.headcount" class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 成功提示 Toast -->
    <Teleport to="body">
      <Transition name="toast">
        <div v-if="showSuccessToast" class="toast-overlay">
          <div class="toast-wrapper">
            <div class="toast-card">
              <div class="toast-glow"></div>
              <div class="toast-content">
                <div class="toast-icon-wrapper">
                  <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                <span class="toast-message">{{ toastMessage }}</span>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const jobs = ref([])
const category = ref('')
const showSuccessToast = ref(false)
const toastMessage = ref('')
let toastTimer = null

onMounted(() => load())
async function load() {
  const params = {}
  if (category.value) params.category = category.value
  jobs.value = await request.get('/api/jobs', { params })
}
function showToast(message) {
  toastMessage.value = message
  showSuccessToast.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    showSuccessToast.value = false
  }, 3000)
}

async function apply(job) {
  // 检查岗位投递人数是否已满
  if (job.applied_count >= job.headcount) {
    showToast('该岗位投递已满，请投递其他岗位！')
    return
  }
  try {
    const resumes = await request.get('/api/resumes')
    const active = resumes.find(r => r.status === 'active')
    if (!active) {
      showToast('请先上传简历')
      return
    }
    // 检查是否已达到投递上限
    const applications = await request.get('/api/applications')
    const activeApplications = applications.filter(a =>
      ['待审核', '建议通过', '建议不通过', '已通过'].includes(a.final_status)
    )
    if (activeApplications.length >= 5) {
      showToast('同学！简历投递上限，每人最多投递5次')
      return
    }
    // 立即显示成功弹窗，不等待AI处理
    showToast('同学你好！投递成功3分钟以后将会在我的投递中显示')
    // 异步提交，不阻塞弹窗显示
    request.post('/api/applications', { job_id: job.id, resume_id: active.id }).catch(error => {
      console.error('投递失败:', error)
    })
  } catch (error) {
    const msg = error.response?.data?.message || error.message || '投递失败，请重试'
    showToast(msg)
  }
}
</script>

<style>
/* Toast 弹窗样式 - 全局样式确保 Teleport 后仍然生效 */
.toast-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 99999;
  pointer-events: none;
}

.toast-wrapper {
  position: relative;
  animation: toast-bounce 0.5s ease-out;
  pointer-events: auto;
}

.toast-card {
  position: relative;
  padding: 2px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(249, 115, 22, 0.8) 0%, rgba(239, 68, 68, 0.8) 50%, rgba(249, 115, 22, 0.8) 100%);
  box-shadow: 0 12px 40px rgba(239, 68, 68, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.2) inset;
}

.toast-glow {
  position: absolute;
  inset: -4px;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(249, 115, 22, 0.5) 0%, rgba(239, 68, 68, 0.5) 100%);
  filter: blur(12px);
  z-index: -1;
  opacity: 0.7;
  animation: pulse-glow 2s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% { opacity: 0.5; transform: scale(1); }
  50% { opacity: 0.8; transform: scale(1.02); }
}

@keyframes toast-bounce {
  0% { opacity: 0; transform: scale(0.5); }
  50% { transform: scale(1.05); }
  70% { transform: scale(0.95); }
  100% { opacity: 1; transform: scale(1); }
}

.toast-content {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  padding: 1.25rem 2rem;
  background: #ffffff;
  border-radius: 14px;
  min-width: 200px;
}

.toast-icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
  box-shadow: 0 2px 8px rgba(251, 191, 36, 0.3);
}

.toast-icon {
  width: 20px;
  height: 20px;
  color: #f59e0b;
  stroke-width: 3;
}

.toast-message {
  font-size: 1rem;
  font-weight: 600;
  color: #1f2937;
  letter-spacing: 0.02em;
}

/* Toast transition */
.toast-enter-active {
  transition: opacity 0.3s ease;
}

.toast-leave-active {
  transition: opacity 0.2s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
}
</style>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1rem; }
.warning-banner {
  background: linear-gradient(135deg, #fff3cd 0%, #ffeaa7 100%);
  border: 1px solid #f59e0b;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 1.5rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.warning-icon {
  font-size: 1.2rem;
}
.warning-text {
  color: #92400e;
  font-size: 0.95rem;
  font-weight: 500;
}
.filters { display: flex; gap: 1rem; align-items: center; margin-bottom: 1.5rem; }
.filters .input { width: 260px; }

/* 岗位卡片网格 - 与岗位管理页面一致 */
.jobs-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.2rem;
}

.job-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 1.25rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  border: 1px solid #e8eef4;
  transition: all 0.2s ease;
  cursor: pointer;
}

.job-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.job-card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.75rem;
  gap: 0.75rem;
}

.job-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1a1a2e;
  line-height: 1.4;
  flex: 1;
}

.job-salary {
  font-size: 1rem;
  font-weight: 700;
  color: #f56c6c;
  white-space: nowrap;
}

.job-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.tag {
  font-size: 0.75rem;
  color: #64748b;
  background: #f4f7fb;
  padding: 0.25rem 0.6rem;
  border-radius: 4px;
}
.tag-full {
  background: #fee2e2;
  color: #dc2626;
  font-weight: 600;
}

.job-divider {
  height: 1px;
  background: #e8eef4;
  margin: 0.75rem 0;
}

.job-card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.company-name {
  font-size: 0.875rem;
  color: #4a5568;
}

/* 精美投递按钮 */
.btn-apply-premium {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1.2rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #fff;
  background: linear-gradient(135deg, #f97316 0%, #ef4444 50%, #f97316 100%);
  background-size: 200% 100%;
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(239, 68, 68, 0.3), 0 0 0 1px rgba(255, 255, 255, 0.1) inset;
  overflow: hidden;
}

.btn-apply-premium::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 50%);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.btn-apply-premium:hover {
  background-position: 100% 0;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(239, 68, 68, 0.4), 0 0 20px rgba(249, 115, 22, 0.3);
}

.btn-apply-premium:hover::before {
  opacity: 1;
}

.btn-apply-premium:active {
  transform: translateY(0);
}

.btn-apply-premium.btn-disabled {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7281 100%);
  cursor: not-allowed;
  box-shadow: none;
}

.btn-apply-premium.btn-disabled:hover {
  transform: none;
  box-shadow: none;
}

.btn-icon {
  width: 14px;
  height: 14px;
  transition: transform 0.3s ease;
}

.btn-apply-premium:hover .btn-icon {
  transform: translate(2px, -2px);
}

/* 响应式布局 */
@media (max-width: 1200px) {
  .jobs-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .jobs-grid {
    grid-template-columns: 1fr;
  }
  .filters {
    flex-direction: column;
    align-items: stretch;
  }
  .filters .input {
    width: 100%;
  }
}
</style>
