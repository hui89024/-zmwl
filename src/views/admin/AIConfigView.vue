<template>
  <div>
    <h2 class="page-title">AI模型配置</h2>
    <div class="card">
      <form @submit.prevent="saveConfig">
        <div class="form-section">
          <h4>API配置</h4>
          <div class="form-grid">
            <div class="form-item full">
              <label>API代理地址</label>
              <input
                class="input"
                v-model="config.baseURL"
                placeholder="https://api.example.com"
                required
              />
            </div>
            <div class="form-item full">
              <label>API密钥</label>
              <div class="password-wrapper">
                <input
                  :type="showKey ? 'text' : 'password'"
                  class="input"
                  v-model="config.apiKey"
                  placeholder="sk-xxxxxxxx"
                  required
                />
                <button type="button" class="toggle-btn" @click="showKey = !showKey">
                  {{ showKey ? '隐藏' : '显示' }}
                </button>
              </div>
            </div>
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

        <div class="form-section">
          <h4>模型参数</h4>
          <div class="form-grid">
            <div class="form-item">
              <label>温度 (Temperature)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                class="input"
                v-model="config.temperature"
                placeholder="0.7"
              />
              <span class="hint">0-2之间，越高越随机</span>
            </div>
            <div class="form-item">
              <label>最大Token</label>
              <input
                type="number"
                min="1"
                max="8192"
                class="input"
                v-model="config.maxTokens"
                placeholder="2000"
              />
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-secondary" @click="testConnection" :disabled="testing">
            {{ testing ? '测试中...' : '测试连接' }}
          </button>
          <button type="submit" class="btn-primary">保存配置</button>
        </div>
      </form>
    </div>

    <div v-if="testResult" class="card" :class="{ 'test-success': testResult.success, 'test-error': !testResult.success }">
      <p>{{ testResult.message }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const showKey = ref(false)
const testing = ref(false)
const testResult = ref(null)

const config = ref({
  baseURL: 'https://aiproxy.bja.sealos.run',
  apiKey: 'sk-1slayCDo7sQoFiEV0MCRmSWvnEZy3e1QHiyueRBQnUZI4RiQ',
  model: 'MiniMax-M2.7-highspeed',
  provider: 'openai',
  temperature: 0.7,
  maxTokens: 2000
})

onMounted(async () => {
  try {
    const data = await request.get('/api/admin/ai-config')
    if (data) {
      config.value = { ...config.value, ...data }
    }
  } catch (e) {
    // 使用默认配置
  }
})

async function saveConfig() {
  try {
    await request.post('/api/admin/ai-config', config.value)
    await proxy.$alert('配置已保存')
  } catch (e) {
    await proxy.$alert('保存失败: ' + e.message)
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }

.form-section { margin-bottom: 2rem; }
.form-section h4 {
  font-size: 1.1rem;
  color: #1a1a2e;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #e8eef4;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.form-item { display: flex; flex-direction: column; }
.form-item.full { grid-column: 1 / -1; }

.form-item label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #4a5568;
  margin-bottom: 0.5rem;
}

.form-item .hint {
  font-size: 0.75rem;
  color: #a0aec0;
  margin-top: 0.25rem;
}

.password-wrapper {
  display: flex;
  gap: 0.5rem;
}
.password-wrapper .input { flex: 1; }
.toggle-btn {
  padding: 0 1rem;
  background: #f4f7fb;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.875rem;
  color: #4a5568;
}
.toggle-btn:hover { background: #e8eef4; }

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #e8eef4;
}

.test-success { background: #f0fff4; border-color: #68d391; }
.test-success p { color: #22543d; }
.test-error { background: #fff5f5; border-color: #fc8181; }
.test-error p { color: #742a2a; }

@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
  .form-actions { flex-direction: column; }
}
</style>
