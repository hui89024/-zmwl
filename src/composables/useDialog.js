import { reactive } from 'vue'

const state = reactive({
  visible: false,
  type: 'alert',
  title: '提示',
  message: '',
  placeholder: '',
  confirmText: '确定',
  cancelText: '取消'
})

let resolvePromise = null
let rejectPromise = null

export function $alert(message, title = '提示') {
  state.type = 'alert'
  state.title = title
  state.message = message
  state.visible = true

  return new Promise((resolve) => {
    resolvePromise = resolve
  })
}

export function $confirm(message, title = '确认') {
  state.type = 'confirm'
  state.title = title
  state.message = message
  state.visible = true

  return new Promise((resolve, reject) => {
    resolvePromise = resolve
    rejectPromise = reject
  })
}

export function $prompt(message, placeholder = '', title = '输入') {
  state.type = 'prompt'
  state.title = title
  state.message = message
  state.placeholder = placeholder
  state.visible = true

  return new Promise((resolve, reject) => {
    resolvePromise = resolve
    rejectPromise = reject
  })
}

function handleConfirm(value) {
  state.visible = false
  if (resolvePromise) {
    resolvePromise(value)
    resolvePromise = null
    rejectPromise = null
  }
}

function handleCancel() {
  state.visible = false
  if (rejectPromise) {
    rejectPromise(new Error('Cancelled'))
  }
  resolvePromise = null
  rejectPromise = null
}

function handleClose() {
  handleCancel()
}

export function useDialog() {
  return {
    state,
    $alert,
    $confirm,
    $prompt,
    handleConfirm,
    handleCancel,
    handleClose
  }
}
