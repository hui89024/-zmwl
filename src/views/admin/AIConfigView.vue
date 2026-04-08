<template>
  <div class="ai-config-page">
    <div class="page-header">
      <div class="header-icon">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2a4 4 0 0 1 4 4v1a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z"/>
          <path d="M12 14v4"/>
          <circle cx="12" cy="19" r="2"/>
          <path d="M7 19H4a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2h3"/>
          <path d="M17 19h3a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2h-3"/>
        </svg>
      </div>
      <div class="header-text">
        <h2 class="page-title">AI模型配置</h2>
        <p class="page-desc">配置大语言模型接口，用于简历评分和智能匹配</p>
      </div>
    </div>

    <div class="config-content">
      <form @submit.prevent="saveConfig">
        <!-- API配置卡片 -->
        <div class="config-card">
          <div class="card-header">
            <span class="card-icon">🔌</span>
            <h3>API配置</h3>
          </div>
          <div class="card-body">
            <div class="form-item">
              <label>API代理地址</label>
              <div class="input-wrapper">
                <span class="input-prefix">URL</span>
                <input
                  class="input with-prefix"
                  v-model="config.baseURL"
                  placeholder="https://api.example.com"
                  required
                />
              </div>
            </div>

            <div class="form-item">
              <label>API密钥</label>
              <div class="input-wrapper">
                <input
                  :type="showKey ? 'text' : 'password'"
                  class="input"
                  v-model="config.apiKey"
                  placeholder="sk-xxxxxxxx"
                  required
                />
                <button type="button" class="toggle-btn" @click="showKey = !showKey">
                  {{ showKey ? '🙈' : '👁️' }}
                </button>
              </div>
            </div>

            <div class="form-row">
              <div class="form-item">
                <label>模型名称</label>
                <input
                  class="input"
                  v-model="config.model"
                  placeholder="gpt-4o"
                  required
                />
              </div>
              <div class="form-item">
                <label>接口类型</label>
                <select class="input" v-model="config.provider" required>
                  <option value="openai">OpenAI兼容</option>
                  <option value="azure">Azure OpenAI</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- 模型参数卡片 -->
        <div class="config-card">
          <div class="card-header">
            <span class="card-icon">⚙️</span>
            <h3>模型参数</h3>
          </div>
          <div class="card-body">
            <div class="form-row">
              <div class="form-item">
                <label>
                  温度 (Temperature)
                  <span class="param-badge">0-2</span>
                </label>
                <div class="slider-wrapper">
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    v-model="config.temperature"
                    class="slider"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    class="input slider-value"
                    v-model="config.temperature"
                  />
                </div>
                <span class="hint">较低值更确定性，较高值更有创造性</span>
              </div>
              <div class="form-item">
                <label>
                  最大Token
                  <span class="param-badge">1-8192</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="8192"
                  class="input"
                  v-model="config.maxTokens"
                  placeholder="2000"
                />
                <span class="hint">单次回复的最大令牌数</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="action-bar">
          <button type="button" class="btn-test" @click="testConnection" :disabled="testing">
            <span v-if="testing" class="loading-spinner"></span>
            <span v-else>🔗</span>
            {{ testing ? '测试中...' : '测试连接' }}
          </button>
          <div class="action-right">
            <button type="button" class="btn-reset" @click="resetConfig">
              ↺ 重置
            </button>
            <button type="submit" class="btn-save" :disabled="saving">
              <span v-if="saving" class="loading-spinner"></span>
              {{ saving ? '保存中...' : '💾 保存配置' }}
            </button>
          </div>
        </div>
      </form>

      <!-- 测试结果 -->
      <Transition name="fade">
        <div v-if="testResult" class="result-card" :class="{ 'result-success': testResult.success, 'result-error': !testResult.success }">
          <div class="result-icon">{{ testResult.success ? '✅' : '❌' }}</div>
          <div class="result-content">
            <p class="result-title">{{ testResult.success ? '连接成功' : '连接失败' }}</p>
            <p class="result-message">{{ testResult.message }}</p>
          </div>
          <button class="result-close" @click="testResult = null">×</button>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const showKey = ref(false)
const testing = ref(false)
const saving = ref(false)
const testResult = ref(null)

const defaultConfig = {
  baseURL: '',
  apiKey: '',
  model: '',
  provider: 'openai',
  temperature: 0.7,
  maxTokens: 2000
}

const config = ref({ ...defaultConfig })

onMounted(async () => {
  try {
    const data = await request.get('/api/admin/ai-config')
    if (data) {
      config.value = { ...defaultConfig, ...data }
    }
  } catch (e) {
    // 使用默认配置
  }
})

function resetConfig() {
  config.value = { ...defaultConfig }
}

async function saveConfig() {
  saving.value = true
  try {
    await request.post('/api/admin/ai-config', config.value)
    await proxy.$alert('配置已保存')
  } catch (e) {
    await proxy.$alert('保存失败: ' + e.message)
  } finally {
    saving.value = false
  }
}

async function testConnection() {
  testing.value = true
  testResult.value = null
  try {
    const res = await request.post('/api/admin/ai-config/test', {
      baseURL: config.value.baseURL,
      apiKey: config.value.apiKey,
      model: config.value.model,
      provider: config.value.provider
    })
    testResult.value = { success: true, message: '连接成功！模型: ' + res.model }
  } catch (e) {
    testResult.value = { success: false, message: '连接失败: ' + e.message }
  } finally {
    testing.value = false
  }
}
</script>

<style scoped>
.ai-config-page {
  max-width: 900px;
  margin: 0 auto;
  padding: 1.5rem;
}

/* 页面头部 */
.page-header {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 2rem;
  padding: 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  color: white;
}

.header-icon {
  width: 56px;
  height: 56px;
  background: rgba(255,255,255,0.2);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.header-icon svg {
  stroke: white;
}

.header-text {
  flex: 1;
}

.page-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 0.25rem 0;
  color: white;
}

.page-desc {
  font-size: 0.9rem;
  opacity: 0.9;
  margin: 0;
}

/* 配置卡片 */
.config-content {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.config-card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
  overflow: hidden;
  transition: box-shadow 0.2s;
}

.config-card:hover {
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem 1.25rem;
  background: #f8fafc;
  border-bottom: 1px solid #e8eef4;
}

.card-header h3 {
  font-size: 1rem;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0;
}

.card-icon {
  font-size: 1.25rem;
}

.card-body {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

/* 表单项 */
.form-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.form-item label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #4a5568;
}

.param-badge {
  font-size: 0.7rem;
  font-weight: 500;
  padding: 0.15rem 0.4rem;
  background: #edf2f7;
  border-radius: 4px;
  color: #718096;
}

.form-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.25rem;
}

.input-wrapper {
  display: flex;
  align-items: center;
  background: #f8fafc;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  overflow: hidden;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.input-wrapper:focus-within {
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.input-prefix {
  padding: 0 0.75rem;
  background: #edf2f7;
  color: #718096;
  font-size: 0.8rem;
  font-weight: 600;
  height: 100%;
  display: flex;
  align-items: center;
  border-right: 1px solid #e8eef4;
}

.input.with-prefix {
  border: none;
  border-radius: 0;
  flex: 1;
}

.input-wrapper .input {
  border: none;
  background: transparent;
  border-radius: 0;
}

.input {
  padding: 0.75rem 1rem;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  font-size: 0.9rem;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.toggle-btn {
  padding: 0.5rem 0.75rem;
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 1rem;
}

.toggle-btn:hover {
  background: #edf2f7;
}

.hint {
  font-size: 0.75rem;
  color: #a0aec0;
}

/* 滑块 */
.slider-wrapper {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.slider {
  flex: 1;
  height: 6px;
  -webkit-appearance: none;
  background: #e8eef4;
  border-radius: 3px;
  outline: none;
}

.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 18px;
  height: 18px;
  background: #667eea;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(102, 126, 234, 0.4);
}

.slider-value {
  width: 70px;
  text-align: center;
}

/* 操作栏 */
.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 0;
}

.action-right {
  display: flex;
  gap: 0.75rem;
}

.btn-test {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: white;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  color: #4a5568;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-test:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #667eea;
  color: #667eea;
}

.btn-reset {
  padding: 0.75rem 1.25rem;
  background: white;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  color: #718096;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-reset:hover {
  background: #f8fafc;
  color: #4a5568;
}

.btn-save {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  color: white;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.btn-save:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-test:disabled, .btn-save:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 加载动画 */
.loading-spinner {
  width: 16px;
  height: 16px;
  border: 2px solid transparent;
  border-top-color: currentColor;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 结果卡片 */
.result-card {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-radius: 12px;
  position: relative;
}

.result-success {
  background: linear-gradient(135deg, #f0fff4 0%, #c6f6d5 100%);
  border: 1px solid #68d391;
}

.result-error {
  background: linear-gradient(135deg, #fff5f5 0%, #fed7d7 100%);
  border: 1px solid #fc8181;
}

.result-icon {
  font-size: 1.5rem;
}

.result-content {
  flex: 1;
}

.result-title {
  font-weight: 600;
  margin: 0 0 0.25rem 0;
  color: #1a1a2e;
}

.result-message {
  margin: 0;
  font-size: 0.875rem;
  color: #4a5568;
}

.result-close {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  width: 24px;
  height: 24px;
  border: none;
  background: rgba(0,0,0,0.1);
  border-radius: 50%;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  color: #4a5568;
}

/* 过渡动画 */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

/* 响应式 */
@media (max-width: 640px) {
  .ai-config-page {
    padding: 1rem;
  }
  
  .page-header {
    flex-direction: column;
    text-align: center;
  }
  
  .header-icon {
    margin: 0 auto;
  }
  
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .action-bar {
    flex-direction: column;
    gap: 1rem;
  }
  
  .action-right {
    width: 100%;
  }
  
  .action-right button {
    flex: 1;
  }
}
</style>
