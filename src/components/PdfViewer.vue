<template>
  <div class="pdf-viewer-container">
    <!-- 工具栏 -->
    <div class="pdf-toolbar">
      <div class="pdf-nav">
        <button
          class="pdf-btn"
          :disabled="currentPage <= 1"
          @click="prevPage"
        >
          上一页
        </button>
        <span class="pdf-page-info">
          {{ currentPage }} / {{ totalPages }}
        </span>
        <button
          class="pdf-btn"
          :disabled="currentPage >= totalPages"
          @click="nextPage"
        >
          下一页
        </button>
      </div>
      <div class="pdf-zoom">
        <button
          class="pdf-btn"
          :disabled="scale <= 0.5"
          @click="zoomOut"
        >
          缩小
        </button>
        <span class="pdf-zoom-level">{{ Math.round(scale * 100) }}%</span>
        <button
          class="pdf-btn"
          :disabled="scale >= 3"
          @click="zoomIn"
        >
          放大
        </button>
        <button class="pdf-btn" @click="zoomFit">
          适合宽度
        </button>
      </div>
    </div>

    <!-- PDF 渲染区域 - 可滚动 -->
    <div ref="containerRef" class="pdf-canvas-container">
      <div v-if="loading" class="pdf-loading">
        <div class="pdf-spinner"></div>
        <p>加载中...</p>
      </div>
      <div v-else-if="error" class="pdf-error">
        <p>{{ error }}</p>
        <p v-if="errorDetail" class="pdf-error-detail">{{ errorDetail }}</p>
      </div>
      <div v-else class="pdf-page-wrapper">
        <canvas ref="canvasRef" class="pdf-canvas"></canvas>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'

// 设置本地 worker 路径
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

const props = defineProps({
  url: {
    type: String,
    required: true
  }
})

// 响应式状态
const loading = ref(true)
const error = ref('')
const errorDetail = ref('')
const currentPage = ref(1)
const totalPages = ref(0)
const scale = ref(1.0)

// DOM 引用
const containerRef = ref(null)
const canvasRef = ref(null)

// PDF 文档实例
let pdfDoc = null

// 计算适应容器宽度的缩放比例
function calculateFitScale() {
  if (!containerRef.value || !pdfDoc) return 1.0
  return 1.0 // 默认保持1.0，让容器滚动
}

// 加载 PDF
async function loadPdf() {
  if (!props.url) {
    error.value = 'PDF 地址为空'
    loading.value = false
    return
  }

  loading.value = true
  error.value = ''
  errorDetail.value = ''

  try {
    // 加载 PDF 文档
    const loadingTask = pdfjsLib.getDocument({
      url: props.url,
      withCredentials: false
    })

    pdfDoc = await loadingTask.promise
    totalPages.value = pdfDoc.numPages
    currentPage.value = 1

    // 等待 DOM 更新后再渲染
    await nextTick()
    // 延迟一点时间确保 canvas 元素已准备好
    setTimeout(async () => {
      await renderPage()
    }, 100)
  } catch (err) {
    console.error('PDF 加载失败:', err)
    error.value = '无法加载 PDF 文件'
    errorDetail.value = err.message || '请检查文件链接是否有效'
  } finally {
    loading.value = false
  }
}

// 渲染页面
async function renderPage() {
  if (!pdfDoc || !canvasRef.value) {
    console.log('无法渲染: pdfDoc 或 canvasRef 不存在')
    return
  }

  try {
    const page = await pdfDoc.getPage(currentPage.value)
    const canvas = canvasRef.value

    // 确保 canvas 元素在 DOM 中
    if (!canvas.parentNode) {
      console.log('canvas 不在 DOM 中')
      return
    }

    const context = canvas.getContext('2d')

    // 清除之前的内容
    context.clearRect(0, 0, canvas.width, canvas.height)

    // 计算视口
    const viewport = page.getViewport({ scale: scale.value })

    // 设置 canvas 尺寸
    canvas.width = viewport.width
    canvas.height = viewport.height

    // 设置 canvas 样式：宽度100%，高度自适应，保持滚动
    canvas.style.width = '100%'
    canvas.style.height = 'auto'
    canvas.style.maxWidth = 'none'
    canvas.style.display = 'block'

    // 渲染页面
    const renderContext = {
      canvasContext: context,
      viewport: viewport
    }

    await page.render(renderContext).promise
    console.log('PDF 渲染成功')
  } catch (err) {
    console.error('PDF 渲染失败:', err)
    error.value = 'PDF 渲染失败'
    errorDetail.value = err.message
  }
}

// 翻页功能
function prevPage() {
  if (currentPage.value > 1) {
    currentPage.value--
    nextTick(() => {
      setTimeout(() => renderPage(), 50)
    })
  }
}

function nextPage() {
  if (currentPage.value < totalPages.value) {
    currentPage.value++
    nextTick(() => {
      setTimeout(() => renderPage(), 50)
    })
  }
}

// 缩放功能
function zoomIn() {
  if (scale.value < 3) {
    scale.value += 0.25
    nextTick(() => {
      setTimeout(() => renderPage(), 50)
    })
  }
}

function zoomOut() {
  if (scale.value > 0.5) {
    scale.value -= 0.25
    nextTick(() => {
      setTimeout(() => renderPage(), 50)
    })
  }
}

function zoomFit() {
  // 重置为100%并滚动到顶部
  scale.value = 1.0
  nextTick(() => {
    setTimeout(() => {
      renderPage()
      if (containerRef.value) {
        containerRef.value.scrollTop = 0
        containerRef.value.scrollLeft = 0
      }
    }, 50)
  })
}

// 监听 URL 变化
watch(() => props.url, () => {
  if (props.url) {
    loadPdf()
  }
})

// 生命周期
onMounted(() => {
  loadPdf()
})

onUnmounted(() => {
  if (pdfDoc) {
    pdfDoc.destroy()
    pdfDoc = null
  }
})
</script>

<style scoped>
.pdf-viewer-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #525659;
  overflow: hidden;
}

.pdf-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #323639;
  border-bottom: 1px solid #4a4a4a;
  flex-shrink: 0;
}

.pdf-nav,
.pdf-zoom {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pdf-btn {
  padding: 4px 10px;
  font-size: 12px;
  color: #ddd;
  background: #4a4a4a;
  border: 1px solid #5a5a5a;
  border-radius: 3px;
  cursor: pointer;
  transition: all 0.2s;
}

.pdf-btn:hover:not(:disabled) {
  background: #5a5a5a;
  border-color: #009688;
  color: #fff;
}

.pdf-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pdf-page-info,
.pdf-zoom-level {
  font-size: 12px;
  color: #aaa;
  min-width: 50px;
  text-align: center;
}

.pdf-canvas-container {
  flex: 1;
  overflow: auto;
  display: flex;
  justify-content: center;
  padding: 15px;
  /* 启用平滑滚动 */
  scroll-behavior: smooth;
}

.pdf-page-wrapper {
  /* 页面包装器，居中显示 */
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.pdf-canvas {
  background: #fff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  /* 初始宽度100%，允许滚动 */
  max-width: 100%;
  display: block;
}

.pdf-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #aaa;
}

.pdf-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #555;
  border-top-color: #009688;
  border-radius: 50%;
  animation: pdf-spin 1s linear infinite;
  margin-bottom: 15px;
}

@keyframes pdf-spin {
  to {
    transform: rotate(360deg);
  }
}

.pdf-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #aaa;
  text-align: center;
  padding: 20px;
}

.pdf-error p:first-child {
  font-size: 16px;
  margin-bottom: 10px;
}

.pdf-error-detail {
  font-size: 12px;
  color: #777;
  word-break: break-all;
  max-width: 100%;
}

/* 响应式 */
@media (max-width: 600px) {
  .pdf-toolbar {
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }

  .pdf-nav,
  .pdf-zoom {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
  }
}
</style>
