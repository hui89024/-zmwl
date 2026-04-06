// 全局弹窗事件总线
// 用于在非 Vue 组件中触发弹窗

const listeners = []

export function onAlert(callback) {
  listeners.push(callback)
  return () => {
    const index = listeners.indexOf(callback)
    if (index > -1) listeners.splice(index, 1)
  }
}

export function emitAlert(message, title = '提示') {
  listeners.forEach(callback => callback(message, title))
}

// 简单的队列管理
let alertQueue = []
let isShowing = false

export async function showAlert(message, title = '提示') {
  return new Promise((resolve) => {
    alertQueue.push({ message, title, resolve })
    processQueue()
  })
}

async function processQueue() {
  if (isShowing || alertQueue.length === 0) return
  isShowing = true
  const { message, title, resolve } = alertQueue.shift()

  // 如果有监听器，使用监听器
  if (listeners.length > 0) {
    emitAlert(message, title)
  } else {
    // 后备方案：使用原生 alert
    alert(message)
  }

  resolve()
  isShowing = false

  // 处理队列中的下一个
  if (alertQueue.length > 0) {
    setTimeout(processQueue, 100)
  }
}
