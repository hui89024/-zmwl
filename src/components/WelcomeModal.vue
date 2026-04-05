<template>
  <Teleport to="body">
    <Transition name="welcome">
      <div v-if="visible" class="welcome-overlay" @click="handleClose">
        <div class="welcome-card" @click.stop>
          <!-- 背景渐变 -->
          <div class="card-background"></div>

          <!-- 四个角落装饰盒子 -->
          <div class="corner-box box1">
            <div class="box-glow"></div>
          </div>
          <div class="corner-box box2">
            <div class="box-glow"></div>
          </div>
          <div class="corner-box box3">
            <div class="box-glow"></div>
          </div>
          <div class="corner-box box4">
            <div class="box-glow"></div>
          </div>

          <!-- 内容区域 -->
          <div class="card-content">
            <!-- 关闭按钮 -->
            <button class="close-btn" @click="handleClose">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <!-- Logo区域 -->
            <div class="logo-section">
              <div class="logo-ring">
                <img src="/logo.png" alt="职面未来" class="welcome-logo" />
              </div>
            </div>

            <!-- 标题 -->
            <h2 class="welcome-title">欢迎</h2>

            <!-- 欢迎语 -->
            <div class="welcome-message-wrapper">
              <p class="welcome-message">{{ message }}</p>
            </div>

            <!-- 底部按钮 -->
            <div class="welcome-footer">
              <button class="enter-btn" @click="handleClose">
                <span class="btn-text">我知道了</span>
                <span class="btn-shine"></span>
              </button>
            </div>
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
  background: rgba(15, 23, 42, 0.75);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 1rem;
}

/* 卡片主体 */
.welcome-card {
  position: relative;
  width: 420px;
  min-height: 480px;
  background: rgba(255, 255, 255, 0.95);
  border-radius: 30px;
  overflow: hidden;
  box-shadow:
    0 25px 50px -12px rgba(0, 0, 0, 0.35),
    0 0 0 1px rgba(255, 255, 255, 0.3) inset;
  transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
  animation: card-enter 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: scale(0.9) translateY(20px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.welcome-card:hover {
  transform: scale(1.02);
  box-shadow:
    0 35px 60px -15px rgba(0, 0, 0, 0.4),
    0 0 0 1px rgba(255, 255, 255, 0.4) inset;
}

/* 背景渐变 */
.card-background {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 100% 100%,
    #ff89cc 0%,
    #9cb8ec 25%,
    #00ffee 50%,
    #62c2fe 100%
  );
  opacity: 0.15;
  transition: opacity 0.5s ease;
}

.welcome-card:hover .card-background {
  opacity: 0.25;
}

/* 角落装饰盒子 */
.corner-box {
  position: absolute;
  border-radius: 0 20px 0 20px;
  transform-origin: bottom left;
  transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.box-glow {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.4s ease;
}

/* 盒子1 - 最大 */
.box1 {
  width: 120px;
  height: 120px;
  bottom: -120px;
  left: -120px;
  background: linear-gradient(135deg, rgba(255, 137, 204, 0.6), rgba(156, 184, 236, 0.6));
  border-top: 2px solid rgba(255, 255, 255, 0.8);
  border-right: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: rgba(100, 100, 111, 0.2) -7px 7px 29px 0px;
}

.box1 .box-glow {
  background: radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #ff53d4 60%, #62c2fe 90%);
}

/* 盒子2 */
.box2 {
  width: 90px;
  height: 90px;
  bottom: -90px;
  left: -90px;
  background: linear-gradient(135deg, rgba(0, 255, 238, 0.5), rgba(98, 194, 254, 0.5));
  border-top: 2px solid rgba(255, 255, 255, 0.7);
  transition-delay: 0.1s;
}

.box2 .box-glow {
  background: radial-gradient(circle at 30% 107%, #91e9ff 0%, #00ACEE 90%);
}

/* 盒子3 */
.box3 {
  width: 60px;
  height: 60px;
  bottom: -60px;
  left: -60px;
  background: linear-gradient(135deg, rgba(150, 159, 255, 0.5), rgba(179, 73, 255, 0.5));
  border-top: 2px solid rgba(255, 255, 255, 0.6);
  transition-delay: 0.2s;
}

.box3 .box-glow {
  background: radial-gradient(circle at 30% 107%, #969fff 0%, #b349ff 90%);
}

/* 盒子4 - 最小 */
.box4 {
  width: 30px;
  height: 30px;
  bottom: -30px;
  left: -30px;
  background: linear-gradient(135deg, rgba(255, 137, 204, 0.7), rgba(0, 255, 238, 0.7));
  border-top: 1px solid rgba(255, 255, 255, 0.5);
  transition-delay: 0.3s;
}

/* 悬停时展开盒子 */
.welcome-card:hover .box1 {
  bottom: -10px;
  left: -10px;
}

.welcome-card:hover .box2 {
  bottom: -8px;
  left: -8px;
}

.welcome-card:hover .box3 {
  bottom: -6px;
  left: -6px;
}

.welcome-card:hover .box4 {
  bottom: -4px;
  left: -4px;
}

.welcome-card:hover .box-glow {
  opacity: 1;
}

/* 内容区域 */
.card-content {
  position: relative;
  z-index: 10;
  padding: 2rem;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}

/* 关闭按钮 */
.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(241, 245, 249, 0.8);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  color: #64748b;
}

.close-btn:hover {
  background: rgba(226, 232, 240, 1);
  color: #1e293b;
  transform: rotate(90deg);
}

.close-btn svg {
  width: 18px;
  height: 18px;
}

/* Logo区域 */
.logo-section {
  margin-top: 1rem;
  margin-bottom: 1.5rem;
}

.logo-ring {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff89cc 0%, #9cb8ec 30%, #00ffee 60%, #62c2fe 100%);
  padding: 4px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  animation: logo-float 3s ease-in-out infinite;
}

@keyframes logo-float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

.welcome-logo {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: contain;
  background: white;
  padding: 8px;
}

/* 标题 */
.welcome-title {
  font-size: 1.75rem;
  font-weight: 700;
  margin: 0 0 1.25rem;
  background: linear-gradient(135deg, #ff89cc 0%, #9cb8ec 30%, #00ffee 60%, #62c2fe 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-align: center;
}

/* 欢迎语 */
.welcome-message-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.welcome-message {
  font-size: 1rem;
  line-height: 1.9;
  color: #475569;
  text-align: center;
  margin: 0;
  white-space: pre-line;
}

/* 底部按钮 */
.welcome-footer {
  margin-top: 2rem;
  width: 100%;
  display: flex;
  justify-content: center;
}

.enter-btn {
  position: relative;
  padding: 0.875rem 2.5rem;
  font-size: 1rem;
  font-weight: 600;
  color: white;
  background: linear-gradient(135deg, #ff89cc 0%, #9cb8ec 30%, #00ffee 60%, #62c2fe 100%);
  background-size: 200% 200%;
  border: none;
  border-radius: 14px;
  cursor: pointer;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow:
    0 4px 15px rgba(255, 137, 204, 0.3),
    0 4px 15px rgba(0, 255, 238, 0.2);
  animation: gradient-shift 3s ease infinite;
}

@keyframes gradient-shift {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.enter-btn:hover {
  transform: translateY(-3px);
  box-shadow:
    0 8px 25px rgba(255, 137, 204, 0.4),
    0 8px 25px rgba(0, 255, 238, 0.3);
}

.enter-btn:active {
  transform: translateY(-1px);
}

.btn-text {
  position: relative;
  z-index: 1;
}

.btn-shine {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  transition: left 0.5s ease;
}

.enter-btn:hover .btn-shine {
  left: 100%;
}

/* 过渡动画 */
.welcome-enter-active,
.welcome-leave-active {
  transition: opacity 0.4s ease;
}

.welcome-enter-from,
.welcome-leave-to {
  opacity: 0;
}

.welcome-enter-active .welcome-card,
.welcome-leave-active .welcome-card {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.welcome-enter-from .welcome-card {
  opacity: 0;
  transform: scale(0.9) translateY(20px);
}

.welcome-leave-to .welcome-card {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}

/* 响应式适配 */
@media (max-width: 480px) {
  .welcome-card {
    width: 100%;
    max-width: 360px;
    min-height: 420px;
  }

  .card-content {
    padding: 1.5rem;
  }

  .logo-ring {
    width: 80px;
    height: 80px;
  }

  .welcome-title {
    font-size: 1.5rem;
  }

  .welcome-message {
    font-size: 0.95rem;
  }

  .box1 {
    width: 80px;
    height: 80px;
    bottom: -80px;
    left: -80px;
  }

  .box2 {
    width: 60px;
    height: 60px;
    bottom: -60px;
    left: -60px;
  }

  .box3 {
    width: 40px;
    height: 40px;
    bottom: -40px;
    left: -40px;
  }
}
</style>
