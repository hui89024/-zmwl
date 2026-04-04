<template>
  <div>
    <h2>面试评分</h2>
    <table>
      <thead><tr><th>学生</th><th>简历得分</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="s in students" :key="s.id">
          <td>{{ s.real_name || s.username }}</td>
          <td>{{ s.resume_score }}</td>
          <td>
            <button @click="showAiReference(s.id)">AI参考</button>
            <button @click="selectStudent(s)">打分</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="aiRef" class="ai-box">
      <h4>AI 面试参考</h4>
      <pre>{{ aiRef }}</pre>
    </div>

    <div v-if="selected" class="form-box">
      <h4>为 {{ selected.real_name || selected.username }} 打分</h4>
      <label>表达能力：<input type="number" v-model.number="form.expression_score" min="0" max="100" /></label>
      <label>专业知识：<input type="number" v-model.number="form.knowledge_score" min="0" max="100" /></label>
      <label>应变能力：<input type="number" v-model.number="form.adaptability_score" min="0" max="100" /></label>
      <label>职业素养：<input type="number" v-model.number="form.professionalism_score" min="0" max="100" /></label>
      <label>评语：<textarea v-model="form.comment"></textarea></label>
      <button @click="submit">提交</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '../../utils/request.js'

const students = ref([])
const selected = ref(null)
const aiRef = ref('')
const form = ref({ expression_score: 0, knowledge_score: 0, adaptability_score: 0, professionalism_score: 0, comment: '' })

onMounted(() => load())
async function load() { students.value = await request.get('/api/interviews/eligible-students') }
async function showAiReference(studentId) {
  const res = await request.post('/api/interviews/ai-reference', { student_id: studentId })
  aiRef.value = res.reference
}
function selectStudent(s) {
  selected.value = s
  aiRef.value = ''
  form.value = { expression_score: 0, knowledge_score: 0, adaptability_score: 0, professionalism_score: 0, comment: '' }
}
async function submit() {
  await request.post('/api/interviews', { student_id: selected.value.id, ...form.value })
  alert('评分已保存')
  selected.value = null
  load()
}
</script>

<style scoped>
label { display: block; margin: 0.5rem 0; }
input, textarea { padding: 0.4rem; width: 200px; }
.ai-box, .form-box { background: #fff; padding: 1rem; margin-top: 1rem; border-radius: 6px; }
</style>
