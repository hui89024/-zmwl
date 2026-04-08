<template>
  <div class="ai-prompt-config">
    <h2 class="page-title">AI提示词配置</h2>
    <p class="page-desc">自定义AI各场景的提示词模板，优化AI生成效果</p>

    <!-- 提示词列表 -->
    <div class="prompt-list">
      <div
        v-for="prompt in prompts"
        :key="prompt.prompt_key"
        class="prompt-card"
        :class="{ disabled: !prompt.is_enabled }"
      >
        <div class="prompt-header">
          <h3>{{ prompt.prompt_name }}</h3>
          <span class="badge" :class="prompt.is_enabled ? 'active' : 'inactive'">
            {{ prompt.is_enabled ? '启用' : '禁用' }}
          </span>
        </div>
        <p class="description">{{ prompt.description }}</p>
        <div class="prompt-actions">
          <button class="btn-primary" @click="openEditModal(prompt)">编辑</button>
          <button class="btn-secondary" @click="testPrompt(prompt)">测试</button>
          <button class="btn-danger" @click="resetPrompt(prompt)">恢复默认</button>
        </div>
      </div>
    </div>

    <!-- 编辑弹窗 -->
    <div v-if="editingPrompt" class="modal-overlay" @click.self="closeEditModal">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3>编辑提示词 - {{ editingPrompt.prompt_name }}</h3>
          <button class="modal-close" @click="closeEditModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>系统提示词 (可选)</label>
            <textarea v-model="editForm.system_prompt" rows="3" class="input"></textarea>
            <small class="hint">设置AI的角色和行为准则</small>
          </div>

          <div class="form-group">
            <label>用户提示词模板 <span class="required">*</span></label>
            <textarea v-model="editForm.user_prompt" rows="12" class="input"></textarea>
            <small class="hint">可用变量: {{ availableVariables }}</small>
          </div>

          <div class="form-group checkbox-group">
            <label class="checkbox-label">
              <input type="checkbox" v-model="editForm.is_enabled" class="checkbox-input" />
              <span class="checkbox-text">启用此提示词</span>
            </label>
          </div>

          <div class="model-params">
            <h4>模型参数覆盖（可选）</h4>
            <div class="form-row">
              <div class="form-item">
                <label>Max Tokens</label>
                <input type="number" v-model.number="editForm.model_params.max_tokens" class="input" />
              </div>
              <div class="form-item">
                <label>Temperature</label>
                <input type="number" step="0.1" min="0" max="2" v-model.number="editForm.model_params.temperature" class="input" />
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-secondary" @click="closeEditModal">取消</button>
          <button class="btn-primary" @click="savePrompt" :disabled="saving">
            {{ saving ? '保存中...' : '保存' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 测试结果弹窗 -->
    <div v-if="testResult" class="modal-overlay" @click.self="closeTestModal">
      <div class="modal-content modal-lg">
        <div class="modal-header">
          <h3>测试结果</h3>
          <button class="modal-close" @click="closeTestModal">&times;</button>
        </div>
        <div class="modal-body">
          <div class="test-section">
            <h4>渲染后的提示词：</h4>
            <pre class="code-block">{{ testResult.renderedPrompt }}</pre>
          </div>
          <div class="test-section" v-if="testResult.systemPrompt">
            <h4>系统提示词：</h4>
            <pre class="code-block">{{ testResult.systemPrompt }}</pre>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-primary" @click="closeTestModal">关闭</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, computed } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const prompts = ref([])
const editingPrompt = ref(null)
const saving = ref(false)
const testResult = ref(null)

const editForm = ref({
  system_prompt: '',
  user_prompt: '',
  variables: [],
  model_params: {},
  is_enabled: true
})

const availableVariables = computed(() => {
  return editForm.value.variables?.join(', ') || '无'
})

onMounted(() => {
  loadPrompts()
})

async function loadPrompts() {
  try {
    prompts.value = await request.get('/api/admin/ai-prompts')
  } catch (error) {
    await proxy.$alert('加载提示词列表失败：' + error.message)
  }
}

function openEditModal(prompt) {
  editingPrompt.value = prompt
  editForm.value = {
    system_prompt: prompt.system_prompt || '',
    user_prompt: prompt.user_prompt || '',
    variables: prompt.variables || [],
    model_params: { ...(prompt.model_params || {}) },
    is_enabled: prompt.is_enabled
  }
}

function closeEditModal() {
  editingPrompt.value = null
  editForm.value = {
    system_prompt: '',
    user_prompt: '',
    variables: [],
    model_params: {},
    is_enabled: true
  }
}

async function savePrompt() {
  if (!editForm.value.user_prompt.trim()) {
    await proxy.$alert('用户提示词不能为空')
    return
  }

  saving.value = true
  try {
    await request.put(`/api/admin/ai-prompts/${editingPrompt.value.prompt_key}`, editForm.value)
    await proxy.$alert('保存成功')
    closeEditModal()
    await loadPrompts()
  } catch (error) {
    await proxy.$alert('保存失败：' + error.message)
  } finally {
    saving.value = false
  }
}

async function testPrompt(prompt) {
  try {
    // 获取详情
    const detail = await request.get(`/api/admin/ai-prompts/${prompt.prompt_key}`)

    // 构造测试数据
    const testData = {}
    for (const varName of detail.variables || []) {
      switch (varName) {
        case 'resumeText':
          testData[varName] = '【示例简历内容】\n姓名：张三\n学历：本科，计算机科学与技术\n技能：Java, Python, Spring Boot\n实习经历：XX公司Java开发实习生，参与微服务架构设计...'
          break
        case 'previousScore':
          testData[varName] = '65'
          break
        case 'previousReason':
          testData[varName] = '项目经验描述不够详细，技能匹配度一般'
          break
        case 'jobTitle':
          testData[varName] = 'Java后端工程师'
          break
        case 'jobRequirements':
          testData[varName] = '3年以上Java开发经验，熟悉Spring Cloud，有微服务架构经验'
          break
        case 'expressionScore':
        case 'knowledgeScore':
        case 'adaptabilityScore':
        case 'professionalismScore':
          testData[varName] = '18'
          break
        case 'resumeScore':
          testData[varName] = '85'
          break
        case 'interviewScore':
          testData[varName] = '78'
          break
        case 'jobTitles':
          testData[varName] = 'Java工程师、后端开发、软件工程师'
          break
        default:
          testData[varName] = `[${varName}]`
      }
    }

    const result = await request.post(`/api/admin/ai-prompts/${prompt.prompt_key}/test`, { testData })
    testResult.value = result
  } catch (error) {
    await proxy.$alert('测试失败：' + error.message)
  }
}

function closeTestModal() {
  testResult.value = null
}

async function resetPrompt(prompt) {
  try {
    await proxy.$confirm(`确定要恢复"${prompt.prompt_name}"为默认提示词吗？`)
    await request.post(`/api/admin/ai-prompts/${prompt.prompt_key}/reset`)
    await proxy.$alert('已恢复默认')
    await loadPrompts()
  } catch (error) {
    if (error !== 'cancel') {
      await proxy.$alert('恢复失败：' + error.message)
    }
  }
}
</script>

<style scoped>
.ai-prompt-config {
  max-width: 1200px;
  margin: 0 auto;
}

.page-desc {
  color: #666;
  margin-bottom: 1.5rem;
}

.prompt-list {
  display: grid;
  gap: 1rem;
}

.prompt-card {
  background: white;
  border-radius: 12px;
  padding: 1.25rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8e8e8;
  transition: all 0.2s;
}

.prompt-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.prompt-card.disabled {
  opacity: 0.7;
  background: #f5f5f5;
}

.prompt-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.prompt-header h3 {
  margin: 0;
  font-size: 1.1rem;
  color: #333;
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

.badge.inactive {
  background: #f5f5f5;
  color: #999;
}

.description {
  color: #666;
  margin: 0.5rem 0 1rem;
  font-size: 0.9rem;
}

.prompt-actions {
  display: flex;
  gap: 0.75rem;
}

.prompt-actions button {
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

.btn-danger {
  background: #fff1f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7 !important;
}

.btn-danger:hover {
  background: #ff4d4f;
  color: white;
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
  max-width: 700px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-lg {
  max-width: 800px;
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

.required {
  color: #ff4d4f;
}

.hint {
  color: #999;
  font-size: 0.85rem;
}

textarea.input {
  resize: vertical;
  font-family: monospace;
  font-size: 0.9rem;
  line-height: 1.6;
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

.model-params {
  background: #f8f9fa;
  padding: 1rem;
  border-radius: 8px;
}

.model-params h4 {
  margin: 0 0 1rem;
  font-size: 0.95rem;
  color: #666;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.form-item label {
  font-size: 0.875rem;
  color: #666;
}

/* 测试结果显示 */
.test-section {
  margin-bottom: 1.5rem;
}

.test-section h4 {
  margin: 0 0 0.75rem;
  font-size: 0.95rem;
  color: #333;
}

.code-block {
  background: #f5f5f5;
  padding: 1rem;
  border-radius: 8px;
  overflow-x: auto;
  font-family: monospace;
  font-size: 0.85rem;
  line-height: 1.6;
  white-space: pre-wrap;
  word-wrap: break-word;
}

/* 响应式 */
@media (max-width: 640px) {
  .form-row {
    grid-template-columns: 1fr;
  }

  .prompt-actions {
    flex-wrap: wrap;
  }
}
</style>
