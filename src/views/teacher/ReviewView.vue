<template>
  <div>
    <h2>投递复核</h2>
    <table v-if="list.length">
      <thead><tr><th>学生</th><th>岗位</th><th>公司</th><th>AI建议</th><th>匹配度</th><th>当前状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="a in list" :key="a.id">
          <td>{{ a.student_name }}</td>
          <td>{{ a.job_title }}</td>
          <td>{{ a.job_company }}</td>
          <td>{{ a.ai_suggestion }}</td>
          <td>{{ a.ai_match_score }}</td>
          <td>{{ a.final_status }}</td>
          <td>
            <button @click="review(a.id, 'pass')">通过</button>
            <button @click="review(a.id, 'reject')">不通过</button>
          </td>
        </tr>
      </tbody>
    </table>
    <p v-else>暂无待复核投递</p>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const list = ref([])
onMounted(() => load())
async function load() { list.value = await request.get('/api/applications/review') }
async function review(id, action) {
  await request.post(`/api/applications/${id}/review`, { action })
  load()
}
</script>
