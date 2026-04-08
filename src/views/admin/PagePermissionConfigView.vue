<template>
  <div class="page-permission-config">
    <h2 class="page-title">学生端页面权限配置</h2>
    <p class="page-desc">控制学生端各页面的访问权限，支持定时开启/关闭功能</p>

    <!-- 页面权限列表 -->
    <div class="permission-list">
      <div
        v-for="permission in permissions"
        :key="permission.page_key"
        class="permission-card"
        :class="{ disabled: !permission.is_enabled, inaccessible: permission.is_enabled && !permission.is_accessible }"
      >
        <div class="permission-header">
          <div class="permission-info">
            <h3>{{ permission.page_name }}</h3>
            <span class="page-key">{{ permission.page_key }}</span>
          </div>
          <div class="permission-status">
            <span v-if="!permission.is_enabled" class="badge disabled">已禁用</span>
            <span v-else-if="!permission.is_accessible" class="badge pending">待开放</span>
            <span v-else class="badge active">已启用</span>
          </div>
        </div>

        <p class="description">{{ permission.description }}</p>

        <div class="time-info" v-if="permission.start_time || permission.end_time">
          <div v-if="permission.start_time" class="time-item">
            <span class="time-label">开始时间：</span>
            <span class="time-value">{{ formatTime(permission.start_time) }}</span>
          </div>
          <div v-if="permission.end_time" class="time-item">
            <span class="time-label">结束时间：</span>
            <span class="time-value">{{ formatTime(permission.end_time) }}</span>
          </div>
        </div>

        <div class="permission-actions">
          <label class="switch">
            <input type="checkbox" v-model="permission.is_enabled" @change="togglePermission(permission)">
            <span class="slider"></span>
          </label>
          <button class="btn-primary" @click="openEditModal(permission)">编辑</button>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editingPermission" class="modal-overlay" @click.self="closeEditModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>编辑页面权限 - {{ editingPermission.page_name }}</h3>
          <button class="modal-close" @click="closeEditModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>页面标识</label>
            <input type="text" :value="editingPermission.page_key" class="input" disabled />
          </div>

          <div class="form-group">
            <label>页面名称</label>
            <input type="text" :value="editingPermission.page_name" class="input" disabled />
          </div>

          <div class="form-group">
            <label>描述</label>
            <textarea v-model="editForm.description" rows="2" class="input"></textarea>
          </div>

          <div class="form-group checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" v-model="editForm.is_enabled" class="checkbox-input" />
              <span class="checkbox-text">启用此页面</span>
            </label>
          </div>

          <div class="time-config">
            <h4>时间控制（可选）</h4>
            <div class="form-row">
              <div class="form-item">
                <label>开始时间</label>
                <input
                  type="datetime-local"
                  v-model="editForm.start_time"
                  class="input"
                />
                <small class="hint">留空表示立即生效</small>
              </div>
              <div class="form-item">
                <label>结束时间</label>
                <input
                  type="datetime-local"
                  v-model="editForm.end_time"
                  class="input"
                />
                <small class="hint">留空表示永久有效</small>
              </div>
            </div>
          </div>

          <div class="time-help" v-if="timeHelpText">
            <p>{{ timeHelpText }}</p>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" @click="closeEditModal">取消</button>
          <button class="btn-primary" @click="savePermission" :disabled="saving">
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, computed } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const permissions = ref([])
const editingPermission = ref(null)
const saving = ref(false)

const editForm = ref({
  is_enabled: true,
  start_time: '',
  end_time: '',
  description: ''
})

const timeHelpText = computed(() => {
  const { start_time, end_time, is_enabled } = editForm.value
  if (!is_enabled) return '页面已禁用，学生将无法访问'
  if (!start_time && !end_time) return '未设置时间限制，页面永久开放'
  if (start_time && !end_time) return `页面将在 ${formatDateTime(start_time)} 后开放`
  if (!start_time && end_time) return `页面将在 ${formatDateTime(end_time)} 前开放`
  return `页面将在 ${formatDateTime(start_time)} 至 ${formatDateTime(end_time)} 期间开放`
})

onMounted(() => {
  loadPermissions()
})

async function loadPermissions() {
  try {
    permissions.value = await request.get('/api/admin/page-permissions')
  } catch (error) {
    await proxy.$alert('加载页面权限列表失败：' + error.message)
  }
}

function formatTime(timeStr) {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatDateTime(timeStr) {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  return date.toLocaleString('zh-CN')
}

function openEditModal(permission) {
  editingPermission.value = permission
  editForm.value = {
    is_enabled: permission.is_enabled,
    start_time: formatDateTimeLocal(permission.start_time),
    end_time: formatDateTimeLocal(permission.end_time),
    description: permission.description || ''
  }
}

function formatDateTimeLocal(timeStr) {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}-${month}-${day}T${hour}:${minute}`
}

function closeEditModal() {
  editingPermission.value = null
  editForm.value = {
    is_enabled: true,
    start_time: '',
    end_time: '',
    description: ''
  }
}

async function togglePermission(permission) {
  try {
    await request.put(`/api/admin/page-permissions/${permission.page_key}`, {
      is_enabled: permission.is_enabled,
      start_time: permission.start_time,
      end_time: permission.end_time,
      description: permission.description
    })
    await loadPermissions()
  } catch (error) {
    await proxy.$alert('更新失败：' + error.message)
    // 恢复原状态
    permission.is_enabled = !permission.is_enabled
  }
}

async function savePermission() {
  saving.value = true
  try {
    await request.put(`/api/admin/page-permissions/${editingPermission.value.page_key}`, editForm.value)
    await proxy.$alert('保存成功')
    closeEditModal()
    await loadPermissions()
  } catch (error) {
    await proxy.$alert('保存失败：' + error.message)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page-permission-config {
  max-width: 1200px;
  margin: 0 auto;
}

.page-desc {
  color: #666;
  margin-bottom: 1.5rem;
}

.permission-list {
  display: grid;
  gap: 1rem;
}

.permission-card {
  background: white;
  border-radius: 12px;
  padding: 1.25rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8e8e8;
  transition: all 0.2s;
}

.permission-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.permission-card.disabled {
  opacity: 0.7;
  background: #f5f5f5;
}

.permission-card.inaccessible {
  border-left: 4px solid #faad14;
}

.permission-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.75rem;
}

.permission-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.permission-info h3 {
  margin: 0;
  font-size: 1.1rem;
  color: #333;
}

.page-key {
  font-size: 0.8rem;
  color: #999;
  background: #f5f5f5;
  padding: 0.2rem 0.5rem;
  border-radius: 4px;
}

.badge {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
}

.badge.active {
  background: #e6f7e6;
  color: #52c41a;
}

.badge.disabled {
  background: #f5f5f5;
  color: #999;
}

.badge.pending {
  background: #fff7e6;
  color: #faad14;
}

.description {
  color: #666;
  margin: 0.5rem 0;
  font-size: 0.9rem;
}

.time-info {
  background: #f8f9fa;
  padding: 0.75rem;
  border-radius: 8px;
  margin: 0.75rem 0;
}

.time-item {
  display: flex;
  gap: 0.5rem;
  font-size: 0.85rem;
  margin: 0.25rem 0;
}

.time-label {
  color: #666;
}

.time-value {
  color: #333;
  font-weight: 500;
}

.permission-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #eee;
}

/* 开关样式 */
.switch {
  position: relative;
  display: inline-block;
  width: 50px;
  height: 26px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: .4s;
  border-radius: 34px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 18px;
  width: 18px;
  left: 4px;
  bottom: 4px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}

input:checked + .slider {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

input:checked + .slider:before {
  transform: translateX(24px);
}

.permission-actions button {
  padding: 0.5rem 1rem;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f0f0f0;
  color: #333;
}

.btn-secondary:hover {
  background: #e0e0e0;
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
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #eee;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.1rem;
}

.modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  color: #999;
  cursor: pointer;
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
}

.modal-footer {
  padding: 1rem 1.5rem;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

/* 表单样式 */
.form-group {
  margin-bottom: 1.25rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #333;
}

.form-group input.input:disabled {
  background: #f5f5f5;
  color: #999;
}

.hint {
  color: #999;
  font-size: 0.8rem;
  margin-top: 0.25rem;
  display: block;
}

.checkbox-group {
  display: flex;
  align-items: center;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.checkbox-input {
  width: 18px;
  height: 18px;
}

.time-config {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
  margin-top: 1rem;
}

.time-config h4 {
  margin: 0 0 1rem;
  font-size: 0.95rem;
  color: #666;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.time-help {
  margin-top: 1rem;
  padding: 0.75rem;
  background: #e6f7ff;
  border-radius: 8px;
  border-left: 3px solid #1890ff;
}

.time-help p {
  margin: 0;
  font-size: 0.9rem;
  color: #666;
}

/* 响应式 */
@media (max-width: 640px) {
  .page-permission-config {
    padding: 0 0.5rem;
  }

  .page-title {
    font-size: 1.25rem;
  }

  .page-desc {
    font-size: 0.85rem;
  }

  .permission-card {
    padding: 1rem;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .permission-header {
    flex-direction: column;
    gap: 0.75rem;
  }

  .permission-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .permission-info h3 {
    font-size: 1rem;
  }

  .page-key {
    font-size: 0.75rem;
  }

  .permission-status {
    align-self: flex-start;
  }

  .badge {
    font-size: 0.75rem;
    padding: 0.2rem 0.5rem;
  }

  .description {
    font-size: 0.85rem;
  }

  .time-info {
    padding: 0.5rem;
  }

  .time-item {
    font-size: 0.8rem;
    flex-direction: column;
    gap: 0.25rem;
  }

  .permission-actions {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
  }

  .modal-content {
    width: 95%;
    max-height: 85vh;
  }

  .modal-header {
    padding: 0.75rem 1rem;
  }

  .modal-header h3 {
    font-size: 1rem;
  }

  .modal-body {
    padding: 1rem;
  }

  .modal-footer {
    padding: 0.75rem 1rem;
    flex-direction: column;
    gap: 0.5rem;
  }

  .modal-footer button {
    width: 100%;
  }

  .form-group {
    margin-bottom: 1rem;
  }

  .time-config {
    padding: 0.75rem;
  }

  .time-config h4 {
    font-size: 0.9rem;
  }

  .hint {
    font-size: 0.75rem;
  }

  .time-help {
    padding: 0.5rem;
  }

  .time-help p {
    font-size: 0.85rem;
  }
}
</style>
