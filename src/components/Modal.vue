<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="visible" class="modal-overlay" @click="handleOverlayClick">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3>{{ title }}</h3>
            <button class="modal-close" @click="handleClose">&times;</button>
          </div>
          <div class="modal-body">
            <p v-if="type !== 'prompt'">{{ message }}</p>
            <div v-else class="prompt-input-wrapper">
              <p>{{ message }}</p>
              <input
                ref="promptInput"
                v-model="promptValue"
                type="text"
                class="input"
                :placeholder="placeholder"
                @keyup.enter="handleConfirm"
              />
            </div>
          </div>
          <div class="modal-footer">
            <button
              v-if="type === 'confirm' || type === 'prompt'"
              class="btn-secondary"
              @click="handleCancel"
            >
              {{ cancelText }}
            </button>
            <button class="btn-primary" @click="handleConfirm">
              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, nextTick, watch } from 'vue'

const props = defineProps({
  visible: Boolean,
  type: {
    type: String,
    default: 'alert' // alert, confirm, prompt
  },
  title: {
    type: String,
    default: '提示'
  },
  message: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: ''
  },
  confirmText: {
    type: String,
    default: '确定'
  },
  cancelText: {
    type: String,
    default: '取消'
  }
})

const emit = defineEmits(['confirm', 'cancel', 'close'])

const promptValue = ref('')
const promptInput = ref(null)

watch(() => props.visible, (val) => {
  if (val && props.type === 'prompt') {
    promptValue.value = ''
    nextTick(() => {
      promptInput.value?.focus()
    })
  }
})

function handleConfirm() {
  if (props.type === 'prompt') {
    emit('confirm', promptValue.value)
  } else {
    emit('confirm')
  }
}

function handleCancel() {
  emit('cancel')
}

function handleClose() {
  emit('close')
}

function handleOverlayClick() {
  // 点击遮罩层关闭弹窗
  if (props.type === 'alert') {
    handleConfirm()
  } else {
    handleCancel()
  }
}
</script>

<style scoped>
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
  min-width: 360px;
  max-width: 480px;
  width: 100%;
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
}

.modal-body p {
  margin: 0;
  color: #4a5568;
  font-size: 0.95rem;
  line-height: 1.5;
}

.prompt-input-wrapper {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.prompt-input-wrapper input {
  width: 100%;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1rem 1.5rem 1.25rem;
  border-top: 1px solid #e8eef4;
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

@media (max-width: 480px) {
  .modal-container {
    min-width: auto;
    margin: 1rem;
  }
}
</style>
