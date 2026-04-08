import axios from 'axios'
import { showAlert } from './alertBus.js'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 60000  // 增加超时到 60 秒，给 AI 评分留出足够时间
})

request.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

request.interceptors.response.use(
  res => res.data,
  async err => {
    const msg = err.response?.data?.message || err.message || 'Request error'
    // 使用全局弹窗
    await showAlert(msg)
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('role')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default request
