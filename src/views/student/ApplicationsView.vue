<template>
  <div>
    <h2 class="page-title">我的投递</h2>
    <div class="card table-responsive" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>岗位</th><th>公司</th><th>匹配度</th><th>AI建议</th><th>状态</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="a in list" :key="a.id">
            <td>{{ a.job_title }}</td>
            <td>{{ a.job_company }}</td>
            <td>
              <span v-if="a.ai_match_score !== null && a.ai_match_score !== undefined" class="score-badge" :class="getScoreClass(a.ai_match_score)">
                {{ a.ai_match_score }}%
              </span>
              <span v-else class="score-analyzing">分析中...</span>
            </td>
            <td>
              <button v-if="a.ai_suggestion" class="btn-link btn-sm" @click="viewSuggestion(a)">
                查看
              </button>
              <span v-else-if="a.final_status === '待审核'" class="text-analyzing">分析中</span>
              <span v-else class="text-muted">-</span>
            </td>
            <td>
              <span class="badge" :class="statusClass(a.final_status)">{{ a.final_status }}</span>
              <span v-if="a.final_status === '已通过'" class="interview-badge" :class="a.interview_enabled ? 'enabled' : 'disabled'">
                {{ a.interview_enabled ? '✓ 进入面试' : '等待面试' }}
              </span>
            </td>
            <td>
              <button class="btn-secondary" v-if="canWithdraw(a.final_status)" @click="withdraw(a.id)">撤销</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>
      <p>暂无投递记录</p>
    </div>

    <!-- AI建议弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showSuggestionModal" class="modal-overlay" @click="showSuggestionModal = false">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>AI 匹配分析</h3>
              <button class="modal-close" @click="showSuggestionModal = false">&times;</button>
            </div>
            <div class="modal-body" v-if="selectedItem">
              <div class="detail-row">
                <span class="detail-label">匹配度：</span>
                <span class="detail-value">
                  <span class="score-badge" :class="getScoreClass(selectedItem.ai_match_score)">
                    {{ selectedItem.ai_match_score }}%
                  </span>
                </span>
              </div>
              <div class="detail-row block">
                <span class="detail-label">AI 建议：</span>
                <div class="detail-value suggestion-box">{{ selectedItem.ai_suggestion }}</div>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-primary" @click="showSuggestionModal = false">关闭</button>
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

const list = ref([])
const showSuggestionModal = ref(false)
const selectedItem = ref(null)

let loadInterval = null

onMounted(() => {
  load()
  // 启动定时刷新，当有待审核且没有匹配度的记录时
  loadInterval = setInterval(() => {
    const hasPending = list.value.some(a => a.final_status === '待审核' && (a.ai_match_score === null || a.ai_match_score === undefined))
    if (hasPending) {
      load()
    } else {
      clearInterval(loadInterval)
    }
  }, 5000)
})

async function load() {
  try {
    const res = await request.get('/api/applications')
    list.value = Array.isArray(res) ? res : (res.data || res.items || [])
  } catch (error) {
    console.error('加载投递记录失败:', error)
    list.value = []
  }
}

async function withdraw(id) {
  try {
    await proxy.$confirm('确定撤销该投递吗？')
    await request.post(`/api/applications/${id}/withdraw`)
    load()
  } catch {
    // 用户取消
  }
}

function canWithdraw(status) {
  return ['待审核', '建议通过', '建议不通过'].includes(status)
}

function statusClass(status) {
  if (status === '通过' || status === '建议通过' || status === '已通过') return 'badge-success'
  if (status === '不通过' || status === '建议不通过' || status === '未通过') return 'badge-danger'
  return 'badge-warning'
}

function getScoreClass(score) {
  if (score >= 80) return 'score-high'
  if (score >= 60) return 'score-medium'
  return 'score-low'
}

function viewSuggestion(item) {
  selectedItem.value = item
  showSuggestionModal.value = true
}
</script>

<style scoped>
/* 组件特定样式 */
.empty {
  color: #64748b;
  text-align: center;
  padding: 3rem;
}

/* 匹配度徽章 */
.score-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 8px;
  min-width: 36px;
  font-weight: 600;
}

.score-high {
  background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
  color: #fff;
}

.score-medium {
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  color: #fff;
}

.score-low {
  background: linear-gradient(135deg, #f87171 0%, #ef4444 100%);
  color: #fff;
}

.score-analyzing {
  color: #94a3b8;
  font-size: 12px;
}

.text-analyzing {
  color: #f59e0b;
  font-size: 12px;
}

.text-muted {
  color: #999;
}

/* 面试准入徽章 */
.interview-badge {
  display: inline-flex;
  align-items: center;
  margin-left: 6px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 500;
}

.interview-badge.enabled {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: #fff;
}

.interview-badge.disabled {
  background: #f3f4f6;
  color: #6b7280;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 12px;
}

/* 弹窗样式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 15px;
}

.modal-container {
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 500px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  animation: modal-slide-in 0.3s ease-out;
}

@keyframes modal-slide-in {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e293b;
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #94a3b8;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.2s;
}

.modal-close:hover {
  background: #f1f5f9;
  color: #64748b;
}

.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px;
  border-top: 1px solid #f1f5f9;
  flex-shrink: 0;
}

.detail-row {
  display: flex;
  margin-bottom: 16px;
  line-height: 1.6;
}

.detail-row.block {
  flex-direction: column;
}

.detail-label {
  color: #64748b;
  font-size: 0.9rem;
  width: 80px;
  flex-shrink: 0;
  font-weight: 500;
}

.detail-value {
  color: #1e293b;
  font-size: 0.95rem;
}

.suggestion-box {
  margin-top: 8px;
  padding: 16px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-wrap: break-word;
  color: #475569;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
