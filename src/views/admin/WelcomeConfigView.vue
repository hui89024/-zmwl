<template>
  <div>
    <h2 class="page-title">欢迎语配置</h2>
    <div class="card">
      <form @submit.prevent="saveConfig">
        <div class="form-section">
          <h4>登录欢迎弹窗设置</h4>          <p class="form-desc">配置用户登录后显示的欢迎弹窗内容。所有角色登录后都会看到此弹窗。</p>

          <div class="form-item full">
            <label>欢迎语内容</label>
            <textarea
              class="input welcome-textarea"
              v-model="config.message"
              rows="4"
              placeholder="请输入欢迎语..."
              required
            ></textarea>
            <span class="hint">支持多行文本，将显示在欢迎弹窗中</span>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-secondary" @click="preview">预览效果</button>
          <button type="submit" class="btn-primary" :disabled="saving">
            {{ saving ? '保存中...' : '保存配置' }}
          </button>
        </div>
      </form>
    </div>

    <!-- 预览弹窗 -->
    <WelcomeModal
      :visible="showPreview"
      :message="config.message"
      @close="showPreview = false"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'
import WelcomeModal from '../../components/WelcomeModal.vue'

const { proxy } = getCurrentInstance()

const config = ref({
  message: '欢迎来到职面未来——就业模拟系统'
})

const saving = ref(false)
const showPreview = ref(false)

onMounted(async () => {
  try {
    const data = await request.get('/api/system/welcome-config')
    if (data && data.message) {
      config.value.message = data.message
    }
  } catch (e) {
    // 使用默认配置
  }
})

async function saveConfig() {
  saving.value = true
  try {
    await request.put('/api/system/welcome-config', { message: config.value.message })
    if (proxy.$alert) {
      await proxy.$alert('欢迎语配置已保存')
    } else {
      alert('欢迎语配置已保存')
    }
  } catch (e) {
    const msg = e.response?.data?.message || e.message || '保存失败'
    if (proxy.$alert) {
      await proxy.$alert(msg)
    } else {
      alert(msg)
    }
  } finally {
    saving.value = false
  }
}

function preview() {
  showPreview.value = true
}
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }

.form-section { margin-bottom: 1.5rem; }
.form-section h4 {
  font-size: 1.1rem;
  color: #1a1a2e;
  margin-bottom: 0.5rem;
}

.form-desc {
  color: #64748b;
  font-size: 0.9rem;
  margin-bottom: 1.5rem;
  line-height: 1.5;
}

.form-item { display: flex; flex-direction: column; }
.form-item.full { width: 100%; }

.form-item label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #4a5568;
  margin-bottom: 0.5rem;
}

.form-item .hint {
  font-size: 0.75rem;
  color: #a0aec0;
  margin-top: 0.5rem;
}

.welcome-textarea {
  resize: vertical;
  min-height: 100px;
  font-size: 0.95rem;
  line-height: 1.6;
  padding: 0.75rem 1rem;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #e8eef4;
}

.btn-primary {
  padding: 0.75rem 1.5rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: #fff;
  background: #3b82f6;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 0.2s;
}

.btn-primary:hover:not(:disabled) {
  opacity: 0.9;
}

.btn-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-secondary {
  padding: 0.75rem 1.5rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: #4a5568;
  background: #f4f7fb;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: #e8eef4;
}

.input {
  width: 100%;
  padding: 0.625rem 0.875rem;
  border: 1px solid #e8eef4;
  border-radius: 8px;
  font-size: 0.9rem;
  transition: border-color 0.2s, box-shadow 0.2s;
  box-sizing: border-box;
}

.input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.card {
  background: #ffffff;
  border-radius: 16px;
  padding: 1.5rem 2rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  border: 1px solid #e8eef4;
}
</style>
