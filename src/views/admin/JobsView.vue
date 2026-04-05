<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">岗位管理</h2>
      <button class="btn-primary btn-add" @click="openAddModal">
        <span class="plus-icon">+</span> 添加岗位
      </button>
    </div>

    <!-- 岗位卡片列表 -->
    <div class="jobs-grid">
      <div v-for="j in jobs" :key="j.id" class="job-card">
        <div class="job-card-header">
          <div class="job-title">{{ j.title }}</div>
          <div class="job-salary">{{ j.salary_range || '薪资面议' }}</div>
        </div>

        <div class="job-tags">
          <span v-if="j.experience_required" class="tag">{{ j.experience_required }}</span>
          <span v-if="j.education_required" class="tag">{{ j.education_required }}</span>
          <span v-if="j.location" class="tag">{{ j.location }}</span>
          <span v-if="j.headcount && j.headcount > 1" class="tag">招{{ j.headcount }}人</span>
        </div>

        <div class="job-divider"></div>

        <div class="job-card-footer">
          <div class="company-info">
            <span class="company-name">{{ j.company }}</span>
            <span class="status-badge" :class="j.is_active ? 'status-active' : 'status-inactive'">
              {{ j.is_active ? '招聘中' : '已下架' }}
            </span>
          </div>
          <div class="job-actions">
            <button class="btn-text" @click="edit(j)">编辑</button>
            <button class="btn-text btn-danger-text" @click="del(j.id)">删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑岗位弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showModal" class="modal-overlay" @click="closeModal">
          <div class="modal-container" @click.stop>
            <div class="modal-header">
              <h3>{{ editingId ? '编辑岗位' : '添加岗位' }}</h3>
              <button class="modal-close" @click="closeModal">&times;</button>
            </div>
            <div class="modal-body">
              <form class="form-grid" @submit.prevent="saveJob">
                <div class="form-item">
                  <label>岗位名称 <span class="required">*</span></label>
                  <input class="input" v-model="form.title" placeholder="如：前端开发工程师" required />
                </div>
                <div class="form-item">
                  <label>公司名称 <span class="required">*</span></label>
                  <input class="input" v-model="form.company" placeholder="如：某某科技有限公司" required />
                </div>
                <div class="form-item">
                  <label>薪资范围</label>
                  <input class="input" v-model="form.salary_range" placeholder="如：15K-25K" />
                </div>
                <div class="form-item">
                  <label>工作地点</label>
                  <input class="input" v-model="form.location" placeholder="如：北京·朝阳区" />
                </div>
                <div class="form-item">
                  <label>经验要求</label>
                  <input class="input" v-model="form.experience_required" placeholder="如：3-5年" />
                </div>
                <div class="form-item">
                  <label>学历要求</label>
                  <input class="input" v-model="form.education_required" placeholder="如：本科" />
                </div>
                <div class="form-item">
                  <label>招聘人数</label>
                  <input class="input" v-model.number="form.headcount" type="number" min="1" placeholder="招聘人数" />
                </div>
                <div class="form-item">
                  <label>分类</label>
                  <input class="input" v-model="form.category" placeholder="如：技术开发" />
                </div>
                <div class="form-item full">
                  <label>岗位职责</label>
                  <textarea class="input" v-model="form.description" placeholder="请输入岗位职责，多条请换行" rows="3"></textarea>
                </div>
                <div class="form-item full">
                  <label>任职要求</label>
                  <textarea class="input" v-model="form.requirements" placeholder="请输入任职要求，多条请换行" rows="3"></textarea>
                </div>
                <div class="form-item full">
                  <label class="checkbox">
                    <input type="checkbox" v-model="form.is_active" />
                    <span>立即上架</span>
                  </label>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button class="btn-secondary" @click="closeModal">取消</button>
              <button class="btn-primary" @click="saveJob">{{ editingId ? '保存' : '创建' }}</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, reactive, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const jobs = ref([])
const editingId = ref(null)
const showModal = ref(false)
const form = reactive({ title: '', company: '', category: '', location: '', salary_range: '', experience_required: '', education_required: '', headcount: 1, description: '', requirements: '', is_active: true })

onMounted(() => load())
async function load() { jobs.value = await request.get('/api/jobs') }

function resetForm() {
  editingId.value = null
  Object.assign(form, { title: '', company: '', category: '', location: '', salary_range: '', experience_required: '', education_required: '', headcount: 1, description: '', requirements: '', is_active: true })
}

function openAddModal() {
  resetForm()
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  resetForm()
}

async function saveJob() {
  const payload = { ...form, is_active: form.is_active ? 1 : 0 }
  if (editingId.value) {
    await request.put(`/api/jobs/${editingId.value}`, payload)
  } else {
    await request.post('/api/jobs', payload)
  }
  closeModal()
  await proxy.$alert(editingId.value ? '修改成功' : '创建成功')
  load()
}

function edit(j) {
  editingId.value = j.id
  Object.assign(form, { ...j, is_active: !!j.is_active })
  showModal.value = true
}

async function del(id) {
  try {
    await proxy.$confirm('确定删除该岗位吗？')
    await request.delete(`/api/jobs/${id}`)
    await proxy.$alert('删除成功')
    load()
  } catch {
    // 用户取消
  }
}
</script>

<style scoped>
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}
.page-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1a1a2e;
  margin: 0;
}
.btn-add {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.6rem 1.2rem;
}
.plus-icon {
  font-size: 1.2rem;
  font-weight: 500;
}

/* 岗位卡片网格 */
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

.company-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.company-name {
  font-size: 0.875rem;
  color: #4a5568;
}

.status-badge {
  font-size: 0.7rem;
  padding: 0.15rem 0.4rem;
  border-radius: 4px;
  font-weight: 500;
}

.status-active {
  background: #f0fff4;
  color: #38a169;
}

.status-inactive {
  background: #fff5f5;
  color: #e53e3e;
}

.job-actions {
  display: flex;
  gap: 0.75rem;
}

.btn-text {
  background: none;
  border: none;
  color: rgb(16, 137, 211);
  font-size: 0.875rem;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  transition: background 0.2s ease;
}

.btn-text:hover {
  background: #f0f9ff;
}

.btn-danger-text {
  color: #e53e3e;
}

.btn-danger-text:hover {
  background: #fff5f5;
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
  .page-header {
    flex-direction: column;
    gap: 1rem;
    align-items: stretch;
  }
  .btn-add {
    justify-content: center;
  }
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
  padding: 1rem;
}

.modal-container {
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  animation: modal-slide-in 0.2s ease-out;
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
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e8eef4;
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1a1a2e;
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.modal-close:hover {
  background: #f4f7fb;
  color: #1a1a2e;
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem 1.25rem;
  border-top: 1px solid #e8eef4;
  flex-shrink: 0;
}

/* 表单样式 */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.form-item {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.form-item.full {
  grid-column: 1 / -1;
}

.form-item label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #4a5568;
}

.required {
  color: #e53e3e;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.95rem;
  color: #334155;
}

.checkbox input {
  width: 18px;
  height: 18px;
  cursor: pointer;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}

/* Transition animations */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  opacity: 0;
  transform: translateY(-20px) scale(0.95);
}
</style>
