<template>
  <div>
    <h2 class="page-title">岗位广场</h2>
    <div class="warning-banner">
      <span class="warning-icon">⚠️</span>
      <span class="warning-text">岗位列表内的岗位信息均为模拟信息，切勿带入现实！！</span>
    </div>

    <!-- 顶部分类导航栏 -->
    <div class="category-nav">
      <div class="category-scroll">
        <button
          v-for="cat in categories"
          :key="cat.value"
          class="category-btn"
          :class="{ active: selectedCategory === cat.value }"
          @click="selectCategory(cat.value)"
        >
          <span class="category-text">{{ cat.label }}</span>
        </button>
      </div>
      <div class="search-box">
        <input
          type="text"
          v-model="searchKeyword"
          placeholder="搜索岗位..."
          class="search-input"
          @keyup.enter="handleSearch"
        />
        <button class="search-btn" @click="handleSearch">搜索</button>
      </div>
    </div>

    <div class="jobs-grid">
      <div v-for="job in jobs" :key="job.id" class="job-card" @click="openDetail(job)" title="点击查看岗位详情">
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
            @click.stop="apply(job)"
          >
            <span class="btn-text">{{ job.applied_count >= job.headcount ? '投递已满' : '投递简历' }}</span>
            <svg v-if="job.applied_count < job.headcount" class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- 岗位详情弹窗 -->
    <Teleport to="body">
      <Transition name="detail-modal">
        <div v-if="showDetailModal" class="detail-overlay" @click="closeDetail">
          <div class="detail-modal" @click.stop>
            <!-- 头部装饰 -->
            <div class="detail-header-decoration">
              <div class="header-glow"></div>
              <div class="header-pattern"></div>
            </div>

            <!-- 关闭按钮 -->
            <button class="detail-close-btn" @click="closeDetail">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <!-- 内容区域 -->
            <div class="detail-content" v-if="selectedJob">
              <!-- 顶部Logo和标题并排 -->
              <div class="detail-header-row">
                <div class="detail-logo-section">
                  <img src="/logo.png" alt="系统Logo" class="detail-logo" />
                </div>

                <!-- 标题区 -->
                <div class="detail-title-section">
                  <h3 class="detail-job-title">{{ selectedJob.title }}</h3>
                  <div class="detail-job-salary">{{ selectedJob.salary_range || '薪资面议' }}</div>
                </div>
              </div>

              <!-- 公司信息 -->
              <div class="detail-company-section">
                <div class="company-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5" />
                  </svg>
                </div>
                <div class="company-info">
                  <div class="company-name-large">{{ selectedJob.company }}</div>
                  <div class="company-location" v-if="selectedJob.location">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {{ selectedJob.location }}
                  </div>
                  <div class="company-simulation-hint" style="margin-top: 0.375rem;">⚠️ 岗位为模拟岗位</div>
                </div>
              </div>

              <!-- 标签区域 -->
              <div class="detail-tags-section">
                <div class="detail-tag" v-if="selectedJob.experience_required">
                  <span class="tag-label">经验要求</span>
                  <span class="tag-value">{{ selectedJob.experience_required }}</span>
                </div>
                <div class="detail-tag" v-if="selectedJob.education_required">
                  <span class="tag-label">学历要求</span>
                  <span class="tag-value">{{ selectedJob.education_required }}</span>
                </div>
                <div class="detail-tag">
                  <span class="tag-label">招聘人数</span>
                  <span class="tag-value">{{ selectedJob.headcount || 1 }}人</span>
                </div>
                <div class="detail-tag">
                  <span class="tag-label">已投递</span>
                  <span class="tag-value" :class="{ 'tag-value-full': selectedJob.applied_count >= selectedJob.headcount }">
                    {{ selectedJob.applied_count || 0 }}/{{ selectedJob.headcount || 1 }}
                  </span>
                </div>
              </div>

              <!-- 描述区域 -->
              <div class="detail-description-section" v-if="selectedJob.description">
                <h4 class="section-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  岗位描述
                </h4>
                <div class="description-content">{{ selectedJob.description }}</div>
              </div>

              <!-- 要求区域 -->
              <div class="detail-requirements-section" v-if="selectedJob.requirements">
                <h4 class="section-title">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                  </svg>
                  任职要求
                </h4>
                <div class="requirements-content">{{ selectedJob.requirements }}</div>
              </div>

              <!-- 底部操作区 -->
              <div class="detail-footer">
                <button
                  class="btn-detail-apply"
                  :class="{ 'btn-detail-disabled': selectedJob.applied_count >= selectedJob.headcount }"
                  :disabled="selectedJob.applied_count >= selectedJob.headcount"
                  @click="applyFromDetail"
                >
                  <span class="btn-detail-text">{{ selectedJob.applied_count >= selectedJob.headcount ? '投递已满' : '立即投递' }}</span>
                  <svg v-if="selectedJob.applied_count < selectedJob.headcount" class="btn-detail-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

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
import { ref, onMounted, getCurrentInstance, computed } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const jobs = ref([])
const category = ref('')
const selectedCategory = ref('')
const showSuccessToast = ref(false)
const allCategories = ref([])
const searchKeyword = ref('')

// 分类导航 - 动态生成
const categories = computed(() => {
  const base = [{ label: '全部', value: '' }]
  const dynamic = allCategories.value
    .filter(c => c && c.trim())
    .map(c => ({ label: c, value: c }))
  return [...base, ...dynamic]
})

function selectCategory(cat) {
  selectedCategory.value = cat
  load()
}

function handleSearch() {
  load()
}
const toastMessage = ref('')
const showDetailModal = ref(false)
const selectedJob = ref(null)
let toastTimer = null

onMounted(() => {
  loadCategories()
  load()
})

async function loadCategories() {
  try {
    const allJobs = await request.get('/api/jobs')
    const cats = [...new Set(allJobs.map(j => j.category).filter(c => c))]
    allCategories.value = cats
  } catch {}
}

function openDetail(job) {
  selectedJob.value = job
  showDetailModal.value = true
}

function closeDetail() {
  showDetailModal.value = false
  setTimeout(() => {
    selectedJob.value = null
  }, 300)
}

async function applyFromDetail() {
  if (!selectedJob.value) return
  await apply(selectedJob.value)
  closeDetail()
}
async function load() {
  const params = {}
  if (selectedCategory.value) params.category = selectedCategory.value
  const res = await request.get('/api/jobs', { params })
  // 前端搜索过滤
  if (searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.toLowerCase()
    jobs.value = res.filter(job =>
      job.title?.toLowerCase().includes(keyword) ||
      job.company?.toLowerCase().includes(keyword) ||
      job.description?.toLowerCase().includes(keyword)
    )
  } else {
    jobs.value = res
  }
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
    // 等待后端响应后再显示提示
    await request.post('/api/applications', { job_id: job.id, resume_id: active.id })
    showToast('同学你好！投递成功3分钟以后将会在我的投递中显示')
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

/* 分类导航栏 */
.category-nav {
  margin-bottom: 1.5rem;
  background: #ffffff;
  border-radius: 16px;
  padding: 0.75rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  border: 1px solid #e8eef4;
  display: flex;
  gap: 1rem;
  align-items: center;
  position: relative;
}

.category-scroll {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
  padding: 0.25rem 0.5rem;
  flex: 1;
}

.category-scroll::-webkit-scrollbar {
  display: none;
}

.search-box {
  display: flex;
  gap: 0.5rem;
  flex-shrink: 0;
}

.search-input {
  padding: 0.5rem 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 50px;
  font-size: 0.9rem;
  width: 180px;
  outline: none;
  transition: border-color 0.3s;
}

.search-input:focus {
  border-color: #22d3ee;
}

.search-btn {
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #22d3ee 0%, #2dd4bf 100%);
  color: white;
  border: none;
  border-radius: 50px;
  font-size: 0.9rem;
  cursor: pointer;
  transition: all 0.3s;
}

.search-btn:hover {
  box-shadow: 0 4px 15px rgba(34, 211, 238, 0.35);
}

.category-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  border: none;
  border-radius: 50px;
  background: #f4f7fb;
  color: #64748b;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
  flex-shrink: 0;
}

.category-btn:hover {
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.15) 0%, rgba(45, 212, 191, 0.1) 100%);
  color: #0891b2;
  transform: translateY(-2px);
}

.category-btn.active {
  background: linear-gradient(135deg, #22d3ee 0%, #2dd4bf 100%);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 4px 15px rgba(34, 211, 238, 0.35);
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
  .page-title {
    font-size: 1.25rem;
    margin-bottom: 0.75rem;
  }

  .warning-banner {
    padding: 10px 12px;
    margin-bottom: 1rem;
    font-size: 0.85rem;
  }

  /* 移动端 - 隐藏分类导航，只保留搜索 */
  .category-nav {
    margin-bottom: 1rem;
    padding: 0.5rem;
    border-radius: 12px;
  }

  .category-scroll {
    display: none;
  }

  .search-box {
    width: 100%;
    padding: 0;
  }

  .search-input {
    flex: 1;
    width: auto;
    height: 40px;
    font-size: 14px;
  }

  .search-btn {
    height: 40px;
    padding: 0 16px;
    font-size: 14px;
  }

  .filters {
    flex-direction: row;
    align-items: center;
    margin-bottom: 1rem;
    gap: 0.5rem;
  }

  .filters .input {
    width: 100%;
    height: 40px;
    font-size: 14px;
  }

  .filters .btn-primary {
    height: 40px;
    padding: 0 20px;
    white-space: nowrap;
  }

  .jobs-grid {
    grid-template-columns: 1fr;
    gap: 0.875rem;
  }

  .job-card {
    padding: 1rem;
    border-radius: 12px;
  }

  .job-card-header {
    margin-bottom: 0.625rem;
  }

  .job-title {
    font-size: 1rem;
  }

  .job-salary {
    font-size: 0.9rem;
  }

  .job-tags {
    gap: 0.375rem;
    margin-bottom: 0.75rem;
  }

  .tag {
    font-size: 0.7rem;
    padding: 0.2rem 0.5rem;
  }

  .job-divider {
    margin: 0.625rem 0;
  }

  .company-name {
    font-size: 0.8rem;
  }

  .btn-apply-premium {
    padding: 0.4rem 1rem;
    font-size: 0.8rem;
    border-radius: 10px;
  }
}

/* ==================== 岗位详情弹窗样式 ==================== */
.detail-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 1rem;
}

.detail-modal {
  position: relative;
  width: 100%;
  max-width: 600px;
  max-height: 85vh;
  background: #ffffff;
  border-radius: 24px;
  overflow: hidden;
  box-shadow:
    0 25px 50px -12px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(255, 255, 255, 0.5) inset;
  animation: modal-enter 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes modal-enter {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* 头部装饰 */
.detail-header-decoration {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 120px;
  overflow: hidden;
}

.header-glow {
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
  opacity: 0.15;
}

.header-pattern {
  position: absolute;
  top: -50%;
  right: -20%;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, rgba(102, 126, 234, 0.2) 0%, transparent 70%);
  border-radius: 50%;
}

/* 关闭按钮 */
.detail-close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.9);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  color: #64748b;
  z-index: 10;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.detail-close-btn:hover {
  background: #ffffff;
  color: #1e293b;
  transform: rotate(90deg);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.detail-close-btn svg {
  width: 20px;
  height: 20px;
}

/* 内容区域 */
.detail-content {
  position: relative;
  z-index: 1;
  padding: 1.5rem 2rem 2rem;
  overflow-y: auto;
  max-height: calc(85vh - 3.5rem);
}

/* 顶部横向布局 */
.detail-header-row {
  display: flex;
  gap: 2rem;
  margin-bottom: 1.5rem;
  align-items: flex-start;
}

/* Logo区域 */
.detail-logo-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.detail-logo {
  width: 72px;
  height: 72px;
  object-fit: contain;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
}

.company-simulation-hint {
  font-size: 0.75rem;
  color: #ef4444;
  font-weight: 600;
  background: rgba(254, 242, 242, 0.95);
  padding: 0.25rem 0.75rem;
  border-radius: 6px;
  border: 1px solid #fecaca;
  display: inline-block;
}

/* 标题区 */
.detail-title-section {
  flex: 1;
  padding-top: 0.25rem;
}

.detail-job-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 0.5rem;
  line-height: 1.4;
}

.detail-job-salary {
  font-size: 1.25rem;
  font-weight: 700;
  background: linear-gradient(135deg, #f56c6c 0%, #ff8e8e 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 公司信息 */
.detail-company-section {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-radius: 16px;
  margin-bottom: 1.5rem;
  border: 1px solid #e2e8f0;
}

.company-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
}

.company-icon svg {
  width: 24px;
  height: 24px;
}

.company-info {
  flex: 1;
}

.company-name-large {
  font-size: 1.1rem;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.company-location {
  font-size: 0.875rem;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.company-location svg {
  width: 14px;
  height: 14px;
}

/* 标签区域 */
.detail-tags-section {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.detail-tag {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

.tag-label {
  font-size: 0.75rem;
  color: #94a3b8;
  font-weight: 500;
}

.tag-value {
  font-size: 0.95rem;
  color: #1e293b;
  font-weight: 600;
}

.tag-value-full {
  color: #dc2626;
}

/* 描述区域 */
.detail-description-section,
.detail-requirements-section {
  margin-bottom: 1.5rem;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 0.75rem;
}

.section-title svg {
  width: 20px;
  height: 20px;
  color: #667eea;
}

.description-content,
.requirements-content {
  font-size: 0.9rem;
  line-height: 1.8;
  color: #475569;
  white-space: pre-line;
  padding: 1rem 1.25rem;
  background: #f8fafc;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}

/* 底部操作区 */
.detail-footer {
  display: flex;
  justify-content: center;
  padding-top: 0.5rem;
  border-top: 1px solid #e2e8f0;
}

.btn-detail-apply {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.875rem 2.5rem;
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #f97316 0%, #ef4444 50%, #f97316 100%);
  background-size: 200% 100%;
  border: none;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow:
    0 4px 15px rgba(239, 68, 68, 0.3),
    0 0 0 1px rgba(255, 255, 255, 0.1) inset;
}

.btn-detail-apply:hover {
  background-position: 100% 0;
  transform: translateY(-2px);
  box-shadow:
    0 6px 20px rgba(239, 68, 68, 0.4),
    0 0 20px rgba(249, 115, 22, 0.3);
}

.btn-detail-apply:active {
  transform: translateY(0);
}

.btn-detail-icon {
  width: 16px;
  height: 16px;
  transition: transform 0.3s ease;
}

.btn-detail-apply:hover .btn-detail-icon {
  transform: translate(2px, -2px);
}

.btn-detail-disabled {
  background: linear-gradient(135deg, #9ca3af 0%, #6b7281 100%);
  cursor: not-allowed;
  box-shadow: none;
}

.btn-detail-disabled:hover {
  transform: none;
  box-shadow: none;
  background-position: 0 0;
}

/* 弹窗过渡动画 */
.detail-modal-enter-active,
.detail-modal-leave-active {
  transition: opacity 0.3s ease;
}

.detail-modal-enter-from,
.detail-modal-leave-to {
  opacity: 0;
}

.detail-modal-enter-active .detail-modal,
.detail-modal-leave-active .detail-modal {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.detail-modal-enter-from .detail-modal {
  opacity: 0;
  transform: scale(0.9) translateY(20px);
}

.detail-modal-leave-to .detail-modal {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}

/* 响应式适配 */
@media (max-width: 768px) {
  .detail-overlay {
    padding: 0;
    align-items: flex-end;
  }

  .detail-modal {
    max-width: 100%;
    max-height: 90vh;
    margin: 0;
    border-radius: 20px 20px 0 0;
    animation: detail-modal-slide-up 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  @keyframes detail-modal-slide-up {
    from {
      opacity: 0;
      transform: translateY(100%);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .detail-close-btn {
    top: 0.75rem;
    right: 0.75rem;
    width: 36px;
    height: 36px;
    background: rgba(255, 255, 255, 0.95);
  }

  .detail-content {
    padding: 1rem 1rem 1.25rem;
    max-height: calc(90vh - 3rem);
  }

  .detail-header-row {
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .detail-logo {
    width: 56px;
    height: 56px;
  }

  .detail-job-title {
    font-size: 1.15rem;
    margin-bottom: 0.375rem;
  }

  .detail-job-salary {
    font-size: 1rem;
  }

  .detail-company-section {
    padding: 0.875rem 1rem;
    margin-bottom: 1rem;
  }

  .company-icon {
    width: 40px;
    height: 40px;
  }

  .company-icon svg {
    width: 20px;
    height: 20px;
  }

  .company-name-large {
    font-size: 1rem;
  }

  .company-location {
    font-size: 0.8rem;
  }

  .detail-tags-section {
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
    margin-bottom: 1rem;
  }

  .detail-tag {
    padding: 0.625rem 0.875rem;
  }

  .tag-label {
    font-size: 0.7rem;
  }

  .tag-value {
    font-size: 0.875rem;
  }

  .detail-description-section,
  .detail-requirements-section {
    margin-bottom: 1rem;
  }

  .section-title {
    font-size: 0.9rem;
    margin-bottom: 0.5rem;
  }

  .section-title svg {
    width: 18px;
    height: 18px;
  }

  .description-content,
  .requirements-content {
    font-size: 0.85rem;
    padding: 0.875rem 1rem;
  }

  .detail-footer {
    padding-top: 0.5rem;
  }

  .btn-detail-apply {
    width: 100%;
    padding: 0.75rem;
    font-size: 0.95rem;
  }
}

@media (max-width: 480px) {
  .detail-tags-section {
    grid-template-columns: 1fr;
  }

  .detail-header-row {
    flex-direction: row;
    align-items: center;
  }

  .detail-title-section {
    padding-top: 0;
  }

  .company-simulation-hint {
    font-size: 0.7rem;
    padding: 0.2rem 0.5rem;
  }
}
</style>
