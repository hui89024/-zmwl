<template>
  <div>
    <h2 class="page-title">我的投递</h2>
    <div class="card" v-if="list.length">
      <table class="data-table">
        <thead><tr><th>岗位</th><th>公司</th><th>状态</th><th>匹配度</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="a in list" :key="a.id">
            <td>{{ a.job_title }}</td>
            <td>{{ a.job_company }}</td>
            <td><span class="badge" :class="statusClass(a.final_status)">{{ a.final_status }}</span></td>
            <td>{{ a.ai_match_score }}</td>
            <td>
              <button class="btn-secondary" v-if="canWithdraw(a.final_status)" @click="withdraw(a.id)">撤销</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="card empty" v-else>
      <p>暂无投递记录</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance } from 'vue'
import request from '../../utils/request.js'

const { proxy } = getCurrentInstance()

const list = ref([])
onMounted(() => load())
async function load() {
  try {
    const res = await request.get('/api/applications')
    list.value = Array.isArray(res) ? res : (res.data || res.items || [])
  } catch (error) {
    console.error('加载投递记录失败:', error)
    list.value = []
  }
}
async function withdraw(id) {
  try {
    await proxy.$confirm('确定撤销该投递吗？')
    await request.post(`/api/applications/${id}/withdraw`)
    load()
  } catch {
    // 用户取消
  }
}
function canWithdraw(status) {
  return ['待审核', '建议通过', '建议不通过'].includes(status)
}
function statusClass(status) {
  if (status === '通过' || status === '建议通过') return 'badge-success'
  if (status === '不通过' || status === '建议不通过') return 'badge-danger'
  return 'badge-warning'
}
</script>

<style scoped>
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.empty { color: #64748b; text-align: center; padding: 3rem; }
</style>
