import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './assets/main.css'
import { $alert, $confirm, $prompt } from './composables/useDialog.js'

const app = createApp(App)

// 全局弹窗方法
app.config.globalProperties.$alert = $alert
app.config.globalProperties.$confirm = $confirm
app.config.globalProperties.$prompt = $prompt

app.use(router).mount('#app')
