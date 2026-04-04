<template>
  <div>
    <h2>我的投递</h2>
    <table v-if="list.length">
      <thead><tr><th>岗位</th><th>公司</th><th>状态</th><th>匹配度</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="a in list" :key="a.id">
          <td>{{ a.job_title }}</td>
          <td>{{ a.job_company }}</td>
          <td>{{ a.final_status }}</td>
          <td>{{ a.ai_match_score }}</td>
          <td>
            <button v-if="['待审核','建议通过','建议不通过'].includes(a.final_status)" @click="withdraw(a.id)">撤销</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>暂无投递记录</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
onMounted(() => load())
async function load() { list.value = await request.get('/api/applications') }
async function withdraw(id) {
  if (!confirm('确定撤销？')) return
  await request.post(`/api/applications/${id}/withdraw`)
  load()
}
</script>
