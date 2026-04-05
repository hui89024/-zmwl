<template>
  <Teleport to="body">
    <Transition name="welcome">
      <div v-if="visible" class="welcome-overlay" @click="handleClose">
        <div class="welcome-container" @click.stop>
          <div class="welcome-header">
            <div class="logo-wrapper">
              <img src="/logo.png" alt="系统Logo" class="welcome-logo" />
            </div>
            <button class="welcome-close" @click="handleClose">&times;</button>
          </div>
          <div class="welcome-body">
            <h2 class="welcome-title">欢迎</h2>
            <p class="welcome-message">{{ message }}</p>
          </div>
          <div class="welcome-footer">
            <button class="btn-primary" @click="handleClose">我知道了</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
const props = defineProps({
  visible: Boolean,
  message: {
    type: String,
    default: '欢迎来到职面未来——就业模拟系统'
  }
})

const emit = defineEmits(['close'])

function handleClose() {
  emit('close')
}
</script>

<style scoped>
.welcome-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 1rem;
}

.welcome-container {
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  border-radius: 20px;
  box-shadow: 0 25px 80px -12px rgba(0, 0, 0, 0.35);
  min-width: 400px;
  max-width: 520px;
  width: 100%;
  animation: welcome-slide-in 0.3s ease-out;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

@keyframes welcome-slide-in {
  from {
    opacity: 0;
    transform: translateY(-30px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.welcome-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 1.5rem 1.5rem 0.5rem;
  position: relative;
}

.logo-wrapper {
  display: flex;
  align-items: center;
}

.welcome-logo {
  height: 48px;
  width: auto;
  object-fit: contain;
}

.welcome-close {
  background: rgba(241, 245, 249, 0.8);
  border: none;
  font-size: 1.75rem;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.welcome-close:hover {
  background: #e2e8f0;
  color: #1a1a2e;
}

.welcome-body {
  padding: 1rem 2rem 1.5rem;
  text-align: center;
}

.welcome-title {
  margin: 0 0 1rem;
  font-size: 1.5rem;
  font-weight: 700;
  color: #1a1a2e;
  background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.welcome-message {
  margin: 0;
  color: #475569;
  font-size: 1rem;
  line-height: 1.8;
  text-align: center;
}

.welcome-footer {
  display: flex;
  justify-content: center;
  padding: 0 2rem 1.75rem;
}

.btn-primary {
  padding: 0.75rem 2rem;
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
}

.btn-primary:active {
  transform: translateY(0);
}

/* Transition animations */
.welcome-enter-active,
.welcome-leave-active {
  transition: opacity 0.3s ease;
}

.welcome-enter-from,
.welcome-leave-to {
  opacity: 0;
}

.welcome-enter-active .welcome-container,
.welcome-leave-active .welcome-container {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.welcome-enter-from .welcome-container,
.welcome-leave-to .welcome-container {
  opacity: 0;
  transform: translateY(-30px) scale(0.95);
}

@media (max-width: 480px) {
  .welcome-container {
    min-width: auto;
    margin: 1rem;
  }

  .welcome-body {
    padding: 1rem 1.5rem 1.25rem;
  }

  .welcome-message {
    font-size: 0.95rem;
  }
}
</style>
