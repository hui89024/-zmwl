<template>
  <div class="layout">
    <!-- PC端侧边栏 -->
    <aside class="sidebar desktop-only">
      <div class="logo"><img src="/logo.png" alt="职面未来" /></div>
      <nav class="desktop-nav">
        <template v-if="role === 'student'">
          <router-link v-if="canAccess('resume')" to="/student/resume" class="nav-item">
            <span class="nav-icon">📝</span>
            <span class="nav-text">简历管理</span>
          </router-link>
          <router-link v-if="canAccess('jobs')" to="/student/jobs" class="nav-item">
            <span class="nav-icon">💼</span>
            <span class="nav-text">岗位广场</span>
          </router-link>
          <router-link v-if="canAccess('applications')" to="/student/applications" class="nav-item">
            <span class="nav-icon">📨</span>
            <span class="nav-text">我的投递</span>
          </router-link>
          <router-link v-if="canAccess('interview')" to="/student/interview" class="nav-item">
            <span class="nav-icon">💬</span>
            <span class="nav-text">我的面试</span>
          </router-link>
          <router-link v-if="canAccess('score')" to="/student/score" class="nav-item">
            <span class="nav-icon">🏆</span>
            <span class="nav-text">成绩查询</span>
          </router-link>
          <router-link to="/student/help" class="nav-item">
            <span class="nav-icon">📖</span>
            <span class="nav-text">使用帮助</span>
          </router-link>
        </template>
        <template v-else-if="role === 'teacher'">
          <router-link to="/teacher/review" class="nav-item">
            <span class="nav-icon">🔍</span>
            <span class="nav-text">投递复核</span>
          </router-link>
          <router-link to="/teacher/interview" class="nav-item">
            <span class="nav-icon">💬</span>
            <span class="nav-text">面试评分</span>
          </router-link>
          <router-link to="/teacher/resume-scores" class="nav-item">
            <span class="nav-icon">📄</span>
            <span class="nav-text">简历成绩</span>
          </router-link>
          <router-link to="/teacher/scores" class="nav-item">
            <span class="nav-icon">📈</span>
            <span class="nav-text">成绩查看</span>
          </router-link>
          <router-link to="/teacher/help" class="nav-item">
            <span class="nav-icon">📖</span>
            <span class="nav-text">使用帮助</span>
          </router-link>
        </template>
        <template v-else-if="role === 'interviewer'">
          <router-link to="/interviewer/interview" class="nav-item">
            <span class="nav-icon">💬</span>
            <span class="nav-text">面试评分</span>
          </router-link>
          <router-link to="/interviewer/scores" class="nav-item">
            <span class="nav-icon">📈</span>
            <span class="nav-text">面试成绩</span>
          </router-link>
          <router-link to="/interviewer/help" class="nav-item">
            <span class="nav-icon">📖</span>
            <span class="nav-text">使用帮助</span>
          </router-link>
        </template>
        <template v-else-if="role === 'admin'">
          <div class="nav-section">
            <span class="nav-section-title">系统管理</span>
          </div>
          <router-link to="/admin/users" class="nav-item">
            <span class="nav-icon">👤</span>
            <span class="nav-text">用户管理</span>
          </router-link>
          <router-link to="/admin/jobs" class="nav-item">
            <span class="nav-icon">🗂️</span>
            <span class="nav-text">岗位管理</span>
          </router-link>
          <router-link to="/admin/interviews" class="nav-item">
            <span class="nav-icon">👥</span>
            <span class="nav-text">面试分配</span>
          </router-link>
          <router-link to="/admin/signin" class="nav-item">
            <span class="nav-icon">📷</span>
            <span class="nav-text">签到管理</span>
          </router-link>
          <router-link to="/admin/scores" class="nav-item">
            <span class="nav-icon">📊</span>
            <span class="nav-text">成绩总览</span>
          </router-link>
          <router-link to="/admin/logs" class="nav-item">
            <span class="nav-icon">📋</span>
            <span class="nav-text">操作日志</span>
          </router-link>
          <div class="nav-section">
            <span class="nav-section-title">系统配置</span>
          </div>
          <router-link to="/admin/ai-config" class="nav-item">
            <span class="nav-icon">🤖</span>
            <span class="nav-text">AI配置</span>
          </router-link>
          <router-link to="/admin/page-permissions" class="nav-item">
            <span class="nav-icon">🔐</span>
            <span class="nav-text">页面权限</span>
          </router-link>
          <router-link to="/admin/ai-prompts" class="nav-item">
            <span class="nav-icon">📝</span>
            <span class="nav-text">提示词配置</span>
          </router-link>
          <router-link to="/admin/welcome-config" class="nav-item">
            <span class="nav-icon">✨</span>
            <span class="nav-text">欢迎语配置</span>
          </router-link>
          <div class="nav-section">
            <span class="nav-section-title">教师功能</span>
          </div>
          <router-link to="/teacher/review" class="nav-item">
            <span class="nav-icon">🔍</span>
            <span class="nav-text">投递复核</span>
          </router-link>
          <router-link to="/teacher/resume-scores" class="nav-item">
            <span class="nav-icon">📄</span>
            <span class="nav-text">简历成绩</span>
          </router-link>
          <router-link to="/teacher/interview" class="nav-item">
            <span class="nav-icon">💬</span>
            <span class="nav-text">面试评分</span>
          </router-link>
          <router-link to="/teacher/scores" class="nav-item">
            <span class="nav-icon">📈</span>
            <span class="nav-text">成绩查看</span>
          </router-link>
          <router-link to="/admin/help" class="nav-item">
            <span class="nav-icon">📖</span>
            <span class="nav-text">使用帮助</span>
          </router-link>
        </template>
              </nav>

      <!-- 彩蛋动画 -->
      <div class="easter-container">
        <div class="easter-animation">
          <div class="egg">
            <div class="eyes"></div>
          </div>
          <div class="egg-shadow"></div>
          <div class="clouds">
            <div class="cloud1"></div>
            <div class="cloud2"></div>
            <div class="cloud3"></div>
          </div>
        </div>
      </div>

      <div class="logout">
        <div class="user-info">
          <span class="user-name">{{ user?.real_name || user?.username }}</span>
          <router-link :to="helpPath" class="btn-help" title="使用帮助">📖 使用帮助</router-link>
        </div>
        <button class="btn-secondary" @click="logout">退出</button>
      </div>
    </aside>

    <!-- 移动端顶部栏 -->
    <header class="mobile-header mobile-only">
      <div class="mobile-logo">
        <img src="/logo.png" alt="职面未来" />
        <span class="mobile-title">职面未来</span>
      </div>
      <button class="mobile-menu-btn" @click="showMobileMenu = true">
        <span class="menu-icon">☰</span>
      </button>
    </header>

    <!-- 移动端侧边菜单 -->
    <Teleport to="body">
      <Transition name="slide">
        <div v-if="showMobileMenu" class="mobile-menu-overlay" @click="showMobileMenu = false">
          <div class="mobile-menu" @click.stop>
            <div class="mobile-menu-header">
              <div class="mobile-logo">
                <img src="/logo.png" alt="职面未来" />
                <span>职面未来</span>
              </div>
              <button class="close-btn" @click="showMobileMenu = false">✕</button>
            </div>
            <div class="mobile-menu-body">
              <div class="mobile-user-info">
                <span class="user-name">{{ user?.real_name || user?.username }}</span>
                <span class="user-role">{{ roleText }}</span>
              </div>
              <nav class="mobile-nav">
                <template v-if="role === 'student'">
                  <router-link to="/student/resume" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📄</span>
                    <span class="nav-text">简历管理</span>
                  </router-link>
                  <router-link to="/student/jobs" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">🏢</span>
                    <span class="nav-text">岗位广场</span>
                  </router-link>
                  <router-link to="/student/applications" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📬</span>
                    <span class="nav-text">我的投递</span>
                  </router-link>
                  <router-link to="/student/interview" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">💬</span>
                    <span class="nav-text">我的面试</span>
                  </router-link>
                  <router-link to="/student/score" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📊</span>
                    <span class="nav-text">成绩查询</span>
                  </router-link>
                  <router-link to="/student/help" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📖</span>
                    <span class="nav-text">使用帮助</span>
                  </router-link>
                </template>
                <template v-else-if="role === 'teacher'">
                  <router-link to="/teacher/review" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">✅</span>
                    <span class="nav-text">投递复核</span>
                  </router-link>
                  <router-link to="/teacher/interview" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">🎯</span>
                    <span class="nav-text">面试评分</span>
                  </router-link>
                  <router-link to="/teacher/resume-scores" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📄</span>
                    <span class="nav-text">简历成绩</span>
                  </router-link>
                  <router-link to="/teacher/scores" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📊</span>
                    <span class="nav-text">成绩查看</span>
                  </router-link>
                  <router-link to="/teacher/help" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📖</span>
                    <span class="nav-text">使用帮助</span>
                  </router-link>
                </template>
                <template v-else-if="role === 'interviewer'">
                  <router-link to="/interviewer/scores" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📊</span>
                    <span class="nav-text">面试成绩</span>
                  </router-link>
                  <router-link to="/interviewer/help" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📖</span>
                    <span class="nav-text">使用帮助</span>
                  </router-link>
                </template>
                <template v-else-if="role === 'admin'">
                  <div class="mobile-nav-section">系统管理</div>
                  <router-link to="/admin/users" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">👤</span>
                    <span class="nav-text">用户管理</span>
                  </router-link>
                  <router-link to="/admin/jobs" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">🗂️</span>
                    <span class="nav-text">岗位管理</span>
                  </router-link>
                  <router-link to="/admin/interviews" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">👥</span>
                    <span class="nav-text">面试分配</span>
                  </router-link>
                  <router-link to="/admin/signin" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📷</span>
                    <span class="nav-text">签到管理</span>
                  </router-link>
                  <router-link to="/admin/scores" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📊</span>
                    <span class="nav-text">成绩总览</span>
                  </router-link>
                  <router-link to="/admin/logs" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📋</span>
                    <span class="nav-text">操作日志</span>
                  </router-link>
                  <div class="mobile-nav-section">系统配置</div>
                  <router-link to="/admin/page-permissions" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">🔐</span>
                    <span class="nav-text">页面权限</span>
                  </router-link>
                  <router-link to="/admin/ai-config" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">🤖</span>
                    <span class="nav-text">AI配置</span>
                  </router-link>
                  <router-link to="/admin/ai-prompts" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📝</span>
                    <span class="nav-text">提示词配置</span>
                  </router-link>
                  <router-link to="/admin/welcome-config" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">✨</span>
                    <span class="nav-text">欢迎语配置</span>
                  </router-link>
                  <div class="mobile-nav-section">教师功能</div>
                  <router-link to="/teacher/review" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">🔍</span>
                    <span class="nav-text">投递复核</span>
                  </router-link>
                  <router-link to="/teacher/resume-scores" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📄</span>
                    <span class="nav-text">简历成绩</span>
                  </router-link>
                  <router-link to="/teacher/interview" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">💬</span>
                    <span class="nav-text">面试评分</span>
                  </router-link>
                  <router-link to="/teacher/scores" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📈</span>
                    <span class="nav-text">成绩查看</span>
                  </router-link>
                  <router-link to="/admin/help" class="mobile-nav-item" @click="showMobileMenu = false">
                    <span class="nav-icon">📖</span>
                    <span class="nav-text">使用帮助</span>
                  </router-link>
                </template>
              </nav>
              <div class="mobile-menu-actions">
                <router-link :to="helpPath" class="mobile-btn-help" @click="showMobileMenu = false">
                  📖 使用帮助
                </router-link>
                <button class="mobile-btn-logout" @click="logout">
                  🚪 退出登录
                </button>
              </div>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- 主内容区 -->
    <main class="content">
      <router-view />
    </main>

        <!-- 移动端底部导航栏 -->
    <nav class="mobile-bottom-nav mobile-only">
      <template v-if="role === 'student'">
        <router-link v-if="canAccess('resume')" to="/student/resume" class="bottom-nav-item">
          <span class="nav-icon">📄</span>
          <span class="nav-label">简历管理</span>
        </router-link>
        <router-link v-if="canAccess('jobs')" to="/student/jobs" class="bottom-nav-item">
          <span class="nav-icon">🏢</span>
          <span class="nav-label">岗位广场</span>
        </router-link>
        <router-link v-if="canAccess('applications')" to="/student/applications" class="bottom-nav-item">
          <span class="nav-icon">📮</span>
          <span class="nav-label">我的投递</span>
        </router-link>
        <router-link v-if="canAccess('signin')" to="/student/signin" class="bottom-nav-item">
          <span class="nav-icon">📷</span>
          <span class="nav-label">扫码签到</span>
        </router-link>
      </template>
      <template v-else-if="role === 'teacher'">
        <router-link to="/teacher/review" class="bottom-nav-item">
          <span class="nav-icon">✅</span>
          <span class="nav-label">复核</span>
        </router-link>
        <router-link to="/teacher/interview" class="bottom-nav-item">
          <span class="nav-icon">🎯</span>
          <span class="nav-label">面试</span>
        </router-link>
        <router-link to="/teacher/resume-scores" class="bottom-nav-item">
          <span class="nav-icon">📄</span>
          <span class="nav-label">简历</span>
        </router-link>
        <router-link to="/teacher/scores" class="bottom-nav-item">
          <span class="nav-icon">📊</span>
          <span class="nav-label">成绩</span>
        </router-link>
      </template>
      <template v-else-if="role === 'interviewer'">
        <router-link to="/interviewer/scores" class="bottom-nav-item">
          <span class="nav-icon">📊</span>
          <span class="nav-label">面试成绩</span>
        </router-link>
      </template>
      <template v-else-if="role === 'admin'">
        <router-link to="/admin/users" class="bottom-nav-item">
          <span class="nav-icon">👥</span>
          <span class="nav-label">用户</span>
        </router-link>
        <router-link to="/admin/jobs" class="bottom-nav-item">
          <span class="nav-icon">🏢</span>
          <span class="nav-label">岗位</span>
        </router-link>
        <router-link to="/admin/scores" class="bottom-nav-item">
          <span class="nav-icon">📊</span>
          <span class="nav-label">成绩</span>
        </router-link>
        <router-link to="/admin/interviews" class="bottom-nav-item">
          <span class="nav-icon">👥</span>
          <span class="nav-label">分配</span>
        </router-link>
        <router-link to="/admin/logs" class="bottom-nav-item">
          <span class="nav-icon">📋</span>
          <span class="nav-label">日志</span>
        </router-link>
        <router-link to="/admin/ai-config" class="bottom-nav-item">
          <span class="nav-icon">🤖</span>
          <span class="nav-label">AI</span>
        </router-link>
      </template>
    </nav>

    <WelcomeModal
      :visible="showWelcome"
      :message="welcomeMessage"
      @close="closeWelcome"
    />

    <!-- 使用手册弹窗 -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showHelp" class="help-modal-overlay" @click="showHelp = false">
          <div class="help-modal-container" @click.stop>
            <div class="help-modal-header">
              <h3>{{ helpTitle }} - 使用手册</h3>
              <button class="help-modal-close" @click="showHelp = false">✕</button>
            </div>
            <div class="help-modal-body">
              <pre class="help-content">{{ currentHelpContent }}</pre>
            </div>
            <div v-if="role === 'student'" class="help-modal-footer">
              <button class="btn-secondary" @click="openPdfManual">
                📄 查看完整PDF手册
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- PDF手册查看弹窗（仅学生端） -->
    <Teleport to="body">
      <Transition name="modal">
        <div v-if="showPdfViewer" class="pdf-modal-overlay" @click="closePdfViewer">
          <div class="pdf-modal-container" @click.stop>
            <div class="pdf-modal-header">
              <h3>📘 学生端操作手册</h3>
              <div class="pdf-header-actions">
                <button class="btn-zoom" @click="zoomIn" title="放大">+</button>
                <span class="zoom-level">{{ Math.round(pdfZoom * 100) }}%</span>
                <button class="btn-zoom" @click="zoomOut" title="缩小">-</button>
                <button class="pdf-modal-close" @click="closePdfViewer">&times;</button>
              </div>
            </div>
            <div class="pdf-modal-body" @contextmenu.prevent>
              <iframe
                ref="pdfIframe"
                :src="pdfUrl"
                class="pdf-viewer"
                type="application/pdf"
                @contextmenu.prevent
              ></iframe>
              <div class="pdf-overlay" @contextmenu.prevent></div>
            </div>
            <div class="pdf-modal-footer">
              <span class="pdf-hint">⚠️ 仅供在线查看，禁止下载</span>
              <button class="btn-primary" @click="closePdfViewer">关闭</button>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import request from '../utils/request.js'
import { getAccessiblePages } from '../utils/page-permission.js'
import WelcomeModal from './WelcomeModal.vue'

const role = ref(localStorage.getItem('role'))
const user = ref({})
const router = useRouter()

const showWelcome = ref(false)
const welcomeMessage = ref('欢迎来到职面未来——就业模拟系统')
const showHelp = ref(false)
const showHelpOnWelcomeClose = ref(false)
const showMobileMenu = ref(false)

// 页面权限
const accessiblePages = ref([])

// 检查页面是否可访问
function canAccess(pageKey) {
  if (role.value !== 'student') return true
  const page = accessiblePages.value.find(p => p.page_key === pageKey)
  return page ? page.is_accessible : true
}

// PDF查看器状态
const showPdfViewer = ref(false)
const pdfZoom = ref(1)
const pdfUrl = ref('/student-manual.pdf#toolbar=0&navpanes=0&scrollbar=1')

// 打开PDF手册
function openPdfManual() {
  showPdfViewer.value = true
  pdfZoom.value = 1
}

// 关闭PDF查看器
function closePdfViewer() {
  showPdfViewer.value = false
  pdfZoom.value = 1
}

// 放大
function zoomIn() {
  if (pdfZoom.value < 2) {
    pdfZoom.value += 0.1
    updatePdfZoom()
  }
}

// 缩小
function zoomOut() {
  if (pdfZoom.value > 0.5) {
    pdfZoom.value -= 0.1
    updatePdfZoom()
  }
}

// 更新PDF缩放
function updatePdfZoom() {
  const iframe = document.querySelector('.pdf-viewer')
  if (iframe) {
    iframe.style.transform = `scale(${pdfZoom.value})`
    iframe.style.transformOrigin = 'top center'
  }
}

const roleText = computed(() => {
  const map = { student: '学生', teacher: '教师', admin: '管理员', interviewer: '面试官' }
  return map[role.value] || ''
})

// 帮助页面路径
const helpPath = computed(() => {
  const map = { student: '/student/help', teacher: '/teacher/help', admin: '/admin/help', interviewer: '/interviewer/help' }
  return map[role.value] || '/'
})

// 使用手册内容
const helpContent = {
  student: `# 学生端使用手册

职面未来 - 就业模拟系统


## 系统简介

"职面未来"是一款就业模拟系统，帮助学生体验完整的求职流程，包括：
- 简历制作与AI评分
- 岗位浏览与投递
- 面试环节与反馈
- 综合成绩评定


## 功能模块

### 1. 简历管理

操作步骤：
1. 点击左侧导航栏【简历管理】
2. 点击【选择文件】，选择PDF格式的简历
3. 点击【上传简历】完成上传
4. 系统自动进行AI评分（满分100分）
5. 可查看简历评分结果和AI评价

注意事项：
- 只支持PDF格式文件
- 建议简历内容完整，以便获得更准确的AI评分
- 每人只能有一份有效简历


### 2. 岗位广场

操作步骤：
1. 点击左侧导航栏【岗位广场】
2. 使用【分类筛选】输入框，可按岗位分类筛选
3. 浏览岗位卡片，查看岗位名称、公司、薪资、招聘人数
4. 点击【投递简历】按钮进行投递
5. 投递成功后弹出成功提示

投递限制：
- 最大投递数：每人最多5个岗位
- 满员限制：岗位满员后无法投递
- 简历要求：投递前必须先上传简历

温馨提示：
- 页面顶部提示"岗位列表内的岗位信息均为模拟信息，切勿带入现实！"


### 3. 我的投递

操作步骤：
1. 点击左侧导航栏【我的投递】
2. 查看所有已投递岗位的当前状态
3. 对于"待审核"状态的投递，可以：
   - 点击【查看详情】了解投递详情
   - 点击【撤回申请】取消投递

状态说明：
- 待审核：等待教师审核
- 建议通过/建议不通过：AI审核建议
- 已通过：进入面试环节
- 未通过：该岗位投递未成功
- 已撤回：主动取消投递


### 4. 成绩查询

操作步骤：
1. 点击左侧导航栏【成绩查询】
2. 查看各项成绩指标：
   - 简历得分：简历AI评分（满分100）
   - 面试成绩：面试各环节得分（满分70）
   - 最终得分：综合得分（满分100）
3. 查看AI综合评价和改进建议

成绩构成：
最终得分 = 简历得分 * 0.3 + 面试成绩

组成部分 | 满分 | 占比
- 简历得分：100分，占比30%
- 面试成绩：70分，占比70%
- 最终得分：100分，占比100%


## 常见问题

### Q1: 为什么无法投递简历？

投递失败原因排查：
1. 检查是否已上传简历
2. 检查投递数量是否已达上限（每人最多5个）
3. 检查该岗位是否已满员

### Q2: 如何修改已上传的简历？
1. 进入【简历管理】页面
2. 点击【重新上传】按钮
3. 选择新的简历文件上传

### Q3: 投递后可以撤回吗？
- 在【我的投递】页面
- 只有"待审核"状态的投递可以撤回
- 已通过/未通过的投递无法撤回

### Q4: 成绩如何计算？
- 简历得分：AI根据简历内容自动评分
- 面试成绩：教师面试打分（四个维度）
- 最终得分：系统自动加权计算`,
  studentPdf: 'student-manual.pdf',

  teacher: `# 教师端使用手册

职面未来 - 教师管理端


## 系统简介

"职面未来"教师端用于管理学生简历投递、进行面试评分和查看成绩，帮助教师高效完成就业模拟教学任务。


## 功能模块

### 1. 投递复核

页面布局：
- 顶部：筛选工具栏
- 中部：数据列表
- 底部：分页控件

筛选数据：
- 搜索学生：按学生姓名筛选
- 搜索岗位：按岗位名称筛选
- 搜索公司：按公司名称筛选
- 匹配度范围：设置AI匹配度分数区间
- 审核状态：待审核/建议通过/建议不通过/全部

查看详情：
- 点击【查看建议】按钮 - 查看AI匹配建议
- 点击【查看简历】按钮 - 在线预览PDF简历

单条审核：

通过流程：
1. 点击【通过】按钮
2. 弹出修改简历成绩窗口
3. 可修改简历评分（0-100分）
4. 点击【确认通过】完成审核

拒绝流程：
1. 点击【不通过】按钮
2. 确认后直接进入未通过状态

批量审核：
1. 勾选需要批量操作的记录
2. 点击【批量通过】或【批量拒绝】
3. 确认操作

导出数据：
- 点击【导出Excel】按钮
- 导出CSV格式文件，包含：姓名、公司、岗位、简历评分、是否通过

状态说明：
- 待审核：等待人工审核
- 建议通过/建议不通过：AI初步建议
- 已通过：可进入面试环节
- 未通过：投递未成功


### 2. 面试评分

页面布局：
- 左栏：待面试学生列表
- 右栏：面试评分表单

评分操作：

四维度打分（满分制）：

维度 | 满分 | 评分要点
- 表达能力：20分，表达流畅、逻辑清晰
- 专业知识：30分，专业基础扎实、回答问题准确
- 应变能力：30分，问题处理得当、临场反应
- 职业素养：20分，态度端正、职业形象良好

评分流程：
1. 在左侧选择学生
2. 点击【查看简历】预览简历
3. 输入四个维度得分
4. 点击【生成AI评语】
5. 可手动修改评语
6. 点击【保存成绩】提交

注意事项：
- 每个学生在同一岗位只能评分一次
- 已评分学生显示为"已评分"状态
- AI评语字数控制在50-100字


### 3. 成绩查看

查看内容：
- 学生基本信息
- 简历得分（AI评分）
- 面试成绩（原始分）
- 面试加权成绩（满分70）
- 最终得分
- AI综合评价

筛选功能：
- 按学生姓名搜索
- 按最终得分范围筛选
- 按简历得分范围筛选

状态说明：
- 暂无成绩：学生尚未完成面试
- 有成绩：显示具体分数


## 评分标准参考

### 表达能力（20分）

分数区间：
- 18-20分：表达流畅，逻辑清晰，沟通能力强
- 15-17分：表达较好，偶有停顿
- 10-14分：表达一般，需要引导
- 0-9分：表达困难，沟通不畅

### 专业知识（30分）

等级 | 分数 | 说明
- 优秀：27-30分，专业扎实，回答问题准确
- 良好：21-26分，专业较好，基本掌握
- 中等：15-20分，专业知识一般
- 待提高：0-14分，专业知识欠缺

### 应变能力（30分）

等级 | 分数 | 说明
- 优秀：27-30分，应变能力强，处理问题得当
- 良好：21-26分，应变能力较好
- 中等：15-20分，应变能力一般
- 待提高：0-14分，应变能力较弱

### 职业素养（20分）

等级 | 分数 | 说明
- 优秀：18-20分，职业素养高，态度端正
- 良好：15-17分，职业素养较好
- 中等：10-14分，职业素养一般
- 待提高：0-9分，职业素养有待提高


## 常见问题

### Q1: 为什么有些学生没有面试按钮？

可能原因：
- 该学生已完成评分（显示"已评分"）
- 该学生简历审核未通过
- 该学生尚未投递简历

### Q2: 面试评分后可以修改吗？
- 目前不支持修改已保存的评分
- 请确认后再提交

### Q3: AI评语不满意怎么办？
- 可以手动编辑评语内容
- AI评语仅供参考

### Q4: 如何批量处理投递审核？
1. 勾选需要操作的记录（表头复选框可全选当前页）
2. 点击【批量通过】或【批量拒绝】
3. 确认操作

### Q5: 如何查看某个学生的完整信息？
- 在【投递复核】页面点击【查看简历】
- 在【面试评分】页面选择该学生`,

  admin: `# 管理员端使用手册

职面未来 - 系统管理端


## 系统简介

"职面未来"管理员端用于系统整体管理，包括用户管理、岗位管理、成绩总览、AI配置和系统设置等功能。


## 功能模块

### 1. 用户管理

页面布局：
- 顶部：搜索和筛选工具栏
- 中部：用户列表
- 底部：分页控件

查看用户：
- 查看所有用户的基本信息（ID、用户名、角色、姓名、创建时间）
- 使用搜索框按用户名或姓名查找
- 使用角色筛选查看特定类型用户

添加用户：

操作步骤：
1. 点击【添加用户】按钮
2. 填写用户信息：
   - 用户名（必填，唯一）
   - 密码（必填）
   - 角色（必填）：学生/教师/管理员
   - 姓名（可选）
3. 点击【确认】完成添加

编辑用户：
1. 点击用户行后的【编辑】按钮
2. 修改需要更新的字段：
   - 密码（留空表示不修改）
   - 姓名
3. 点击【保存】完成修改

删除用户：
1. 点击用户行后的【删除】按钮
2. 确认删除操作

注意事项：
- 删除用户会同时删除关联的简历、投递、面试等数据
- 管理员账号请谨慎删除
- 用户名一旦创建不能修改


### 2. 岗位管理

添加岗位：

操作步骤：
1. 点击【添加岗位】按钮
2. 填写岗位信息：
   - 岗位名称（必填）
   - 公司名称（必填）
   - 分类（可选）：技术/产品/运营/市场/其他
   - 工作地点（可选）
   - 薪资范围（可选）
   - 招聘人数（可选，默认1人）
   - 经验要求（可选）
   - 学历要求（可选）
   - 岗位描述（可选）
   - 岗位要求（可选）
3. 点击【保存】完成发布

编辑岗位：
1. 点击岗位行后的【编辑】按钮
2. 修改岗位信息
3. 点击【保存】完成更新

启用/停用岗位：
- 点击【停用】按钮暂停岗位展示和投递
- 点击【启用】按钮恢复岗位

删除岗位：
1. 点击岗位行后的【删除】按钮
2. 确认删除操作

注意事项：
- 岗位删除后，相关的投递记录也会被删除
- 建议在招聘结束后停用岗位，而非直接删除


### 3. 成绩总览

查看内容：
- 学生基本信息
- 简历得分（AI评分）
- 面试成绩（原始分）
- 面试加权成绩（满分70）
- 最终得分（简历30% + 面试70%）
- AI综合评价

筛选功能：
- 按学生姓名搜索
- 按分数范围筛选

导出功能：
- 支持导出成绩数据为Excel格式
- 方便进行数据分析和存档


### 4. AI模型配置

配置项说明：

配置项 | 说明 | 示例值
- AI提供商：选择AI服务提供商 | OpenAI / Anthropic
- 基础URL：API接口地址 | https://api.openai.com/v1
- API密钥：服务商提供的密钥 | sk-xxxxxxxx
- 模型名称：使用的模型 | gpt-3.5-turbo / gpt-4
- 温度参数：生成文本的随机性 | 0.7（范围0-1）
- 最大Token：单次请求最大长度 | 2000

添加配置：
1. 点击【添加配置】按钮
2. 填写AI配置信息
3. 点击【保存】

测试连接：
1. 点击配置行后的【测试】按钮
2. 系统测试API连接
3. 显示测试结果

设为默认：
1. 点击配置行后的【设为默认】按钮
2. 该配置将用于系统的AI功能

编辑配置：
1. 点击【编辑】按钮
2. 修改配置信息
3. 点击【保存】

删除配置：
1. 点击【删除】按钮
2. 确认删除操作

注意事项：
- API密钥为敏感信息，请妥善保管
- 修改配置后，新功能立即生效
- 建议先测试连接再设为默认


### 5. 欢迎语配置

操作步骤：
1. 进入【欢迎语配置】页面
2. 在文本框中编辑欢迎语内容
3. 点击【保存】完成设置

显示效果：
- 用户每次登录后自动弹出欢迎弹窗
- 同一会话期间只显示一次


## 系统维护

数据备份建议：
1. 定期导出成绩数据备份
2. 重要操作前备份用户数据
3. 建议每周进行一次完整备份

权限管理：
- 管理员拥有最高权限
- 谨慎分配管理员账号
- 及时清理离职教师账号


## 常见问题

### Q1: 如何重置学生密码？

步骤：
1. 进入【用户管理】页面
2. 找到该学生
3. 点击【编辑】
4. 设置新密码
5. 点击【保存】
6. 通知学生使用新密码登录

### Q2: AI功能无法使用怎么办？

排查步骤：
1. 检查【AI模型配置】是否正确
2. 点击【测试】按钮验证连接
3. 检查API密钥是否有效
4. 检查网络连接是否正常

### Q3: 如何批量导入用户？
- 目前系统暂不支持批量导入
- 需要手动逐个添加

### Q4: 岗位投递人数已满还能增加吗？
- 可以！编辑岗位修改招聘人数
- 修改后立即生效

### Q5: 如何查看系统使用情况？

查看方式：
- 【成绩总览】查看学生活跃度
- 【岗位管理】查看岗位投递情况
- 【用户管理】查看用户数统计


## 安全建议

1. 定期修改管理员密码
2. 不要将管理员账号借给他人
3. 敏感操作前确认数据备份
4. API密钥不要泄露


## 退出系统

点击左侧导航栏底部的【退出】按钮，安全退出系统。


## 技术支持

如有问题，请联系技术支持团队。

系统版本: v1.0.0
最后更新: 2024年`,

  interviewer: `# 面试官端使用手册

职面未来 - 面试官管理端


## 系统简介

"职面未来"面试官端用于对已通过简历审核的学生进行面试评分，帮助完成就业模拟教学任务。


## 功能模块

### 1. 面试评分

面试官可以在"面试评分"功能中：
1. 查看分配给自己的学生列表
2. 查看学生简历信息
3. 对学生进行四维度面试评分
4. 使用AI生成评语
5. 保存面试成绩

评分维度：
- 表达能力（20分）
- 专业知识（30分）
- 应变能力（30分）
- 职业素养（20分）


### 2. 面试成绩查看

查看所有已评分学生的面试成绩，包括：
- 学生基本信息
- 投递岗位信息
- 四维度评分详情
- 面试总分
- 面试时间

支持按学生姓名搜索筛选。


## 评分标准参考

### 表达能力（20分）

等级 | 分数 | 说明
- 优秀：18-20分，表达流畅，逻辑清晰，沟通能力强
- 良好：15-17分，表达较好，偶有停顿
- 一般：10-14分，表达一般，需要引导
- 待提高：0-9分，表达困难，沟通不畅

### 专业知识（30分）

等级 | 分数 | 说明
- 优秀：27-30分，专业扎实，回答问题准确
- 良好：21-26分，专业较好，基本掌握
- 一般：15-20分，专业知识一般
- 待提高：0-14分，专业知识欠缺

### 应变能力（30分）

等级 | 分数 | 说明
- 优秀：27-30分，应变能力强，处理问题得当
- 良好：21-26分，应变能力较好
- 一般：15-20分，应变能力一般
- 待提高：0-14分，应变能力较弱

### 职业素养（20分）

等级 | 分数 | 说明
- 优秀：18-20分，职业素养高，态度端正
- 良好：15-17分，职业素养较好
- 一般：10-14分，职业素养一般
- 待提高：0-9分，职业素养有待提高


## 常见问题

### Q1: 面试官和教师的权限有什么区别？

面试官拥有教师的大部分功能权限，包括：
- 查看分配给自己的学生
- 进行面试评分
- 查看面试成绩

主要区别是面试官通常不需要进行简历复核操作。

### Q2: 如何查看分配给我的学生？

在"面试评分"页面左侧列表中可以查看所有分配给自己的学生。

### Q3: 可以修改已保存的评分吗？

目前不支持修改已保存的评分，请确认后再提交。

### Q4: 如何使用AI评语功能？

在输入各项评分后，点击"生成AI评语"按钮，系统会根据评分生成评语，您也可以手动修改评语内容。


## 退出系统

点击左侧导航栏底部的【退出】按钮，安全退出系统。
`
}

const currentHelpContent = computed(() => {
  return helpContent[role.value] || helpContent.student
})

const helpTitle = computed(() => {
  const titles = { student: '学生端', teacher: '教师端', admin: '管理员端', interviewer: '面试官端' }
  return titles[role.value] || '使用手册'
})

onMounted(async () => {
  try {
    await loadUserInfo()
    
    // 获取学生端页面权限
    if (role.value === 'student') {
      accessiblePages.value = await getAccessiblePages()
    }
    // 获取欢迎语配置
    const config = await request.get('/api/system/welcome-config')
    welcomeMessage.value = config.message

    // 检查是否是本次会话首次登录
    const hasShownWelcome = sessionStorage.getItem('welcome_shown')
    if (!hasShownWelcome) {
      showWelcome.value = true
      sessionStorage.setItem('welcome_shown', 'true')
      // 标记需要在欢迎语关闭后显示使用手册
      showHelpOnWelcomeClose.value = true
    }
  } catch {}
})

function closeWelcome() {
  showWelcome.value = false
  // 如果是首次登录，显示使用手册
  if (showHelpOnWelcomeClose.value) {
    showHelpOnWelcomeClose.value = false
    showHelp.value = true
  }
}

async function loadUserInfo() {
  try {
    const userInfo = await request.get('/api/users/me')
    user.value = userInfo
  } catch {}
}

function logout() {
  localStorage.clear()
  sessionStorage.clear()
  router.push('/login')
}
</script>

<style scoped>
/* ========== 基础布局 ========== */
.layout {
  display: flex;
  height: 100vh;
}

.content {
  flex: 1;
  padding: 2rem;
  overflow: auto;
  background: #f4f7fb;
}

/* ========== PC端侧边栏 ========== */
.sidebar {
  width: 240px;
  background: url('/bjt.jpg') center center / cover no-repeat;
  border-right: 1px solid rgba(34, 211, 238, 0.3);
  display: flex;
  flex-direction: column;
  padding: 1.5rem 0;
  position: relative;
  overflow: hidden;
}

.sidebar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.25) 100%);
  pointer-events: none;
}

.sidebar::after {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(
    45deg,
    transparent 40%,
    rgba(255, 255, 255, 0.03) 50%,
    transparent 60%
  );
  animation: tech-shine 8s ease-in-out infinite;
  pointer-events: none;
}

@keyframes tech-shine {
  0%, 100% { transform: translateX(-100%) rotate(45deg); }
  50% { transform: translateX(100%) rotate(45deg); }
}

.logo {
  padding: 0 1.5rem 1.5rem;
  position: relative;
  z-index: 1;
}

.logo img {
  width: 100%;
  max-width: 180px;
  height: auto;
  filter: drop-shadow(0 2px 8px rgba(0,0,0,0.5)) brightness(1.1);
}

.desktop-nav {
  position: relative;
  z-index: 1;
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
  /* 美化滚动条 */
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #ffffff;
  text-decoration: none;
  padding: 0.75rem 1rem;
  margin: 4px 12px;
  border-radius: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  box-shadow: 0 0 20px rgba(255, 255, 255, 0.3);
}

.nav-item.router-link-active {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.2) 100%);
  color: #ffffff;
  font-weight: 600;
  position: relative;
  box-shadow: 0 0 20px rgba(255, 255, 255, 0.4), inset 0 1px 0 rgba(255,255,255,0.5);
}

.nav-item.router-link-active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  bottom: 8px;
  width: 4px;
  background: linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.8) 100%);
  border-radius: 0 4px 4px 0;
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
}

.nav-icon {
  font-size: 1.2rem;
}

.nav-section {
  padding: 12px 16px 4px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
  margin-top: 4px;
}

.nav-section:first-child {
  border-top: none;
  margin-top: 0;
  padding-top: 8px;
}

.mobile-nav-section {
  padding: 12px 12px 4px;
  color: #0e7490;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  background: rgba(34, 211, 238, 0.08);
  margin: 8px -16px 4px;
}

.logout {
  margin-top: auto;
  border-top: 1px solid rgba(255, 255, 255, 0.25);
  padding: 1rem 1.5rem;
  position: relative;
  z-index: 1;
  flex-shrink: 0;
}

.user-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 0.5rem;
}

.user-name {
  color: #ffffff;
  font-weight: 600;
  font-size: 0.9rem;
}

.btn-help {
  position: relative;
  width: auto;
  height: 32px;
  padding: 0 12px;
  outline: none;
  transition: 0.2s;
  background-color: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.4);
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 6px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  white-space: nowrap;
}

.btn-help:hover {
  background-color: rgba(255, 255, 255, 0.3);
  border-color: rgba(255, 255, 255, 0.6);
  color: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.btn-secondary {
  width: 100%;
  padding: 8px;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  color: #ffffff;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.25);
}

/* 彩蛋动画 - 管理员端隐藏以节省空间 */
.easter-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0.5rem 0;
  position: relative;
  z-index: 1;
  overflow: hidden;
  flex-shrink: 0;
}

.easter-animation {
  position: relative;
  width: 100px;
  height: 90px;
}

.egg {
  position: relative;
  width: 50px;
  height: 66px;
  margin: 0 auto;
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background: linear-gradient(
    295deg,
    #ff595e 15%,
    #8ac926 15%,
    #8ac926 30%,
    #ff595e 30%,
    #ff595e 49%,
    #8ac926 49%,
    #8ac926 70%,
    #ff595e 70%
  );
  overflow: hidden;
  animation: bounce 1s linear infinite;
}

.egg::before,
.egg::after {
  position: absolute;
  content: "";
}

.egg::before {
  width: 70px;
  height: 33px;
  background-color: #1982c4;
  top: 53px;
  left: -10px;
  box-shadow: 0 -16px #ffca3a, 0 -22px #8ac926, 0 -30px #6a4c93, 0 -32px #ffca3a;
}

.egg::after {
  border-radius: 50%;
  width: 5px;
  height: 5px;
  background-color: #ffca3a;
  left: 30px;
  top: 25px;
  box-shadow: -13px 0 #ffca3a, 13px 0 #ffca3a, -27px 0 #ffca3a, -40px 0 #ffca3a;
}

.eyes {
  position: absolute;
  background-color: #333;
  border-radius: 50%;
  width: 7px;
  height: 10px;
  left: 30px;
  top: 40px;
  box-shadow: 7px 0 #333;
}

.eyes::before {
  position: absolute;
  content: "";
  background-color: #fff;
  width: 2px;
  height: 4px;
  border-radius: 50%;
  left: 4px;
  top: 3px;
  box-shadow: 7px 0 #fff;
}

.eyes::after {
  content: "";
  position: absolute;
  width: 70px;
  height: 10px;
  background-color: #1982c4;
  top: -43px;
  left: -35px;
}

@keyframes bounce {
  0% {
    transform: scale(1, 1) translateY(0);
  }
  10% {
    transform: scale(1.1, 0.9) translateY(0);
  }
  30% {
    transform: scale(0.9, 1.1) translateY(-23px) translateX(10px);
  }
  50% {
    transform: scale(1.05, 0.95) translateY(0) translateX(10px) rotate(-10deg);
  }
  58% {
    transform: scale(1, 1) translateY(-2px) translateX(0);
  }
  65% {
    transform: scale(1, 1) translateY(0);
  }
  100% {
    transform: scale(1, 1) translateY(0);
  }
}

.egg-shadow {
  position: absolute;
  z-index: -1;
  background-color: rgba(0, 0, 0, 0.2);
  width: 35px;
  height: 7px;
  border-radius: 50%;
  left: 32px;
  top: 63px;
  animation: move 1s linear infinite;
}

@keyframes move {
  0% {
    transform: translateX(0);
  }
  10% {
    transform: translateX(0) scale(0.8);
  }
  30% {
    transform: translateX(0) scale(0.8);
  }
  50% {
    transform: translateX(10px) scale(0.7);
  }
  58% {
    transform: translateX(7px);
  }
  65% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(0);
  }
}

.clouds {
  position: absolute;
  width: 100px;
  height: 90px;
  top: 0;
  left: 0;
  pointer-events: none;
}

.cloud1,
.cloud2,
.cloud3 {
  position: absolute;
  background-color: rgba(255, 255, 255, 0.8);
  width: 35px;
  height: 9px;
  border-radius: 100px;
}

.cloud1::before,
.cloud2::before,
.cloud3::before {
  position: absolute;
  content: "";
  width: 14px;
  height: 14px;
  top: -7px;
  left: 7px;
  background-color: rgba(255, 255, 255, 0.8);
  border-radius: 50%;
}

.cloud1 {
  top: -50px;
  left: 30px;
  z-index: -1;
  animation: clouds 2s linear infinite;
}

.cloud2 {
  top: -25px;
  left: 60px;
  opacity: 0.5;
  transform: scale(0.7);
  animation: clouds 1.8s linear infinite;
}

.cloud3 {
  top: -35px;
  left: 10px;
  opacity: 0.5;
  transform: scale(0.9);
  animation: clouds 1.5s linear infinite;
  z-index: -2;
}

@keyframes clouds {
  from {
    left: 100px;
  }
  to {
    left: -40px;
  }
}

/* ========== 移动端顶部栏 ========== */
.mobile-header {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 56px;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-bottom: 1px solid rgba(34, 211, 238, 0.3);
  padding: 0 16px;
  align-items: center;
  justify-content: space-between;
  z-index: 100;
}

.mobile-logo {
  display: flex;
  align-items: center;
  gap: 10px;
}

.mobile-logo img {
  width: 36px;
  height: 36px;
  object-fit: contain;
  filter: drop-shadow(0 1px 3px rgba(0,0,0,0.3));
}

.mobile-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #0e7490;
  text-shadow: 0 1px 2px rgba(255,255,255,0.8);
}

.mobile-menu-btn {
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(34, 211, 238, 0.3);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1.2rem;
  color: #0e7490;
}

/* ========== 移动端侧边菜单 ========== */
.mobile-menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
}

.mobile-menu {
  position: absolute;
  top: 0;
  left: 0;
  width: 280px;
  height: 100%;
  background: linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%);
  display: flex;
  flex-direction: column;
}

.mobile-menu-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid rgba(34, 211, 238, 0.3);
}

.mobile-menu-header .mobile-logo img {
  width: 32px;
  height: 32px;
}

.close-btn {
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.5);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  color: #64748b;
}

.mobile-menu-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

.mobile-user-info {
  padding: 12px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 12px;
  margin-bottom: 16px;
}

.mobile-user-info .user-name {
  display: block;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 4px;
}

.mobile-user-info .user-role {
  font-size: 0.85rem;
  color: #64748b;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mobile-nav-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  color: #0f172a;
  text-decoration: none;
  border-radius: 12px;
  font-weight: 500;
  transition: all 0.2s;
}

.mobile-nav-item:hover {
  background: rgba(34, 211, 238, 0.15);
}

.mobile-nav-item.router-link-active {
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.25) 0%, rgba(45, 212, 191, 0.25) 100%);
  color: #0e7490;
  font-weight: 600;
}

.mobile-menu-actions {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 1px solid rgba(34, 211, 238, 0.3);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.mobile-btn-help,
.mobile-btn-logout {
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.mobile-btn-help {
  background: rgba(34, 211, 238, 0.15);
  border: 2px solid #0891b2;
  color: #0891b2;
}

.mobile-btn-logout {
  background: rgba(239, 68, 68, 0.1);
  border: 2px solid #ef4444;
  color: #ef4444;
}

/* ========== 移动端底部导航栏 ========== */
.mobile-bottom-nav {
  display: none;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: 56px;
  background: #fff;
  border-top: 1px solid #e8eef4;
  padding: 0 4px;
  z-index: 100;
  justify-content: space-around;
  align-items: center;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.05);
}

.bottom-nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 4px 8px;
  color: #94a3b8;
  text-decoration: none;
  font-size: 0.65rem;
  border-radius: 8px;
  transition: all 0.2s ease;
  flex: 1;
  min-width: 0;
  max-width: none;
}

.bottom-nav-item .nav-icon {
  font-size: 1.25rem;
  line-height: 1;
  margin-bottom: 2px;
}

.bottom-nav-item.router-link-active {
  color: #0e7490;
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.15) 0%, rgba(45, 212, 191, 0.1) 100%);
  font-weight: 600;
}

.bottom-nav-item.router-link-active .nav-icon {
  transform: scale(1.1);
}

/* ========== 使用手册弹窗样式 ========== */
.help-modal-overlay {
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
  padding: 20px;
}

.help-modal-container {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  width: 100%;
  max-width: 600px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  animation: help-modal-slide 0.3s ease-out;
}

@keyframes help-modal-slide {
  from {
    opacity: 0;
    transform: translateY(-30px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.help-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e8eef4;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  border-radius: 12px 12px 0 0;
}

.help-modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
}

.help-modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
}

.help-modal-close:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #0f172a;
}

.help-modal-body {
  padding: 20px;
  overflow-y: auto;
  flex: 1;
}

.help-content {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 14px;
  line-height: 1.8;
  color: #334155;
  white-space: pre-wrap;
  word-wrap: break-word;
}

.help-content h1,
.help-content h2,
.help-content h3 {
  color: #0f172a;
  margin-top: 1.5em;
  margin-bottom: 0.5em;
}

.help-content h1 {
  font-size: 20px;
  border-bottom: 2px solid #e0f2fe;
  padding-bottom: 8px;
}

.help-content h2 {
  font-size: 16px;
  color: #0891b2;
}

.help-content h3 {
  font-size: 14px;
  color: #0e7490;
}

.help-content ul {
  padding-left: 20px;
}

.help-content li {
  margin-bottom: 4px;
}

.help-modal-footer {
  display: flex;
  justify-content: center;
  padding: 16px 20px;
  border-top: 1px solid #e8eef4;
}

.btn-primary {
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  background: linear-gradient(135deg, #22d3ee 0%, #2dd4bf 100%);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(34, 211, 238, 0.4);
}

.btn-secondary {
  padding: 10px 24px;
  font-size: 14px;
  font-weight: 500;
  color: #0e7490;
  background: #fff;
  border: 1px solid #22d3ee;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-right: 10px;
}

.btn-secondary:hover {
  background: #f0f9ff;
  box-shadow: 0 2px 8px rgba(34, 211, 238, 0.2);
}

/* ========== PDF查看器弹窗样式 ========== */
.pdf-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10000;
  padding: 20px;
}

.pdf-modal-container {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
  width: 100%;
  max-width: 1000px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  animation: pdf-modal-slide 0.3s ease-out;
  overflow: hidden;
}

@keyframes pdf-modal-slide {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.pdf-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e8eef4;
  background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
  flex-shrink: 0;
}

.pdf-modal-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
}

.pdf-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-zoom {
  width: 32px;
  height: 32px;
  background: #fff;
  border: 1px solid #e8eef4;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 600;
  color: #0e7490;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-zoom:hover {
  background: #f0f9ff;
  border-color: #22d3ee;
}

.zoom-level {
  font-size: 14px;
  color: #666;
  min-width: 50px;
  text-align: center;
}

.pdf-modal-close {
  background: none;
  border: none;
  font-size: 24px;
  color: #64748b;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: all 0.2s ease;
  margin-left: 10px;
}

.pdf-modal-close:hover {
  background: rgba(0, 0, 0, 0.05);
  color: #0f172a;
}

.pdf-modal-body {
  flex: 1;
  overflow: hidden;
  position: relative;
  background: #f4f4f4;
}

.pdf-viewer {
  width: 100%;
  height: 100%;
  border: none;
  transition: transform 0.2s ease;
}

.pdf-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: transparent;
  pointer-events: none;
}

.pdf-modal-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-top: 1px solid #e8eef4;
  background: #fff;
  flex-shrink: 0;
}

.pdf-hint {
  font-size: 13px;
  color: #ef6c00;
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 移动端PDF查看器适配 */
@media (max-width: 768px) {
  .pdf-modal-overlay {
    padding: 0;
  }

  .pdf-modal-container {
    max-width: 100%;
    height: 100vh;
    border-radius: 0;
  }

  .pdf-modal-header {
    padding: 12px 16px;
  }

  .pdf-modal-header h3 {
    font-size: 16px;
  }

  .pdf-modal-footer {
    padding: 10px 16px;
    flex-direction: column;
    gap: 10px;
  }

  .pdf-hint {
    font-size: 12px;
  }

  .btn-zoom {
    width: 28px;
    height: 28px;
    font-size: 14px;
  }
}

/* ========== 动画过渡 ========== */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .help-modal-container,
.modal-leave-active .help-modal-container {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.modal-enter-from .help-modal-container,
.modal-leave-to .help-modal-container {
  opacity: 0;
  transform: translateY(-30px) scale(0.95);
}

.slide-enter-active,
.slide-leave-active {
  transition: opacity 0.3s ease;
}

.slide-enter-from,
.slide-leave-to {
  opacity: 0;
}

.slide-enter-active .mobile-menu {
  transition: transform 0.3s ease;
}

.slide-leave-active .mobile-menu {
  transition: transform 0.3s ease;
}

.slide-enter-from .mobile-menu {
  transform: translateX(-100%);
}

.slide-leave-to .mobile-menu {
  transform: translateX(-100%);
}

/* ========== 响应式断点 ========== */

/* 平板和手机端 (<= 1024px) */
@media (max-width: 1024px) {
  .desktop-only {
    display: none !important;
  }

  .mobile-only {
    display: flex !important;
  }

  .layout {
    flex-direction: column;
  }

  .mobile-header {
    display: flex;
    height: 52px;
    padding: 0 12px;
    background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
    border-bottom: 1px solid rgba(34, 211, 238, 0.3);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  }

  .mobile-logo img {
    width: 32px;
    height: 32px;
  }

  .mobile-title {
    font-size: 1rem;
    font-weight: 600;
    color: #0e7490;
  }

  .mobile-menu-btn {
    width: 36px;
    height: 36px;
    background: rgba(255, 255, 255, 0.8);
    border: 1px solid rgba(34, 211, 238, 0.4);
    border-radius: 8px;
    font-size: 1.1rem;
    color: #0e7490;
  }

  .mobile-bottom-nav {
    display: flex;
  }

  .content {
    padding: 0.75rem;
    padding-top: calc(52px + 0.75rem);
    padding-bottom: calc(56px + 0.75rem);
  }
}

/* 平板 (768px - 1024px) */
@media (min-width: 768px) and (max-width: 1024px) {
  .mobile-bottom-nav {
    padding: 0 60px;
  }

  .bottom-nav-item {
    max-width: 120px;
  }
}

/* 手机端 (< 768px) */
@media (max-width: 767px) {
  .content {
    padding: 0.5rem;
    padding-top: calc(52px + 0.5rem);
    padding-bottom: calc(56px + 0.5rem);
  }

  /* 使用手册弹窗全屏适配 */
  .help-modal-overlay {
    padding: 0;
    align-items: flex-end;
  }

  .help-modal-container {
    max-width: 100%;
    width: 100%;
    height: 85vh;
    margin: 0;
    border-radius: 16px 16px 0 0;
    animation: help-modal-slide-up 0.3s ease-out;
  }

  @keyframes help-modal-slide-up {
    from {
      opacity: 0;
      transform: translateY(100%);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .help-modal-header {
    padding: 12px 16px;
    border-radius: 16px 16px 0 0;
  }

  .help-modal-header h3 {
    font-size: 16px;
  }

  .help-modal-close {
    font-size: 20px;
    width: 36px;
    height: 36px;
  }

  .help-modal-body {
    padding: 16px;
  }

  .help-content {
    font-size: 14px;
    line-height: 1.7;
  }

  .help-modal-footer {
    padding: 12px 16px;
    flex-direction: row;
    justify-content: center;
    gap: 12px;
  }

  .help-modal-footer .btn-secondary,
  .help-modal-footer .btn-primary {
    min-width: 100px;
    padding: 10px 20px;
    font-size: 14px;
    white-space: nowrap;
  }
}

/* 小屏手机 (< 400px) */
@media (max-width: 400px) {
  .mobile-bottom-nav {
    padding: 0 2px;
  }

  .bottom-nav-item {
    padding: 4px 4px;
    font-size: 0.6rem;
  }

  .bottom-nav-item .nav-icon {
    font-size: 1.1rem;
  }
}

/* 超小屏手机 (< 360px) */
@media (max-width: 360px) {
  .bottom-nav-item {
    padding: 4px 2px;
    font-size: 0.55rem;
    gap: 1px;
  }

  .bottom-nav-item .nav-icon {
    font-size: 1rem;
  }
}
</style>
