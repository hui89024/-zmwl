<template>
  <div>
    <h2 class="page-title">面试评分</h2>
    <div class="card">
      <table class="data-table">
        <thead><tr><th>学生</th><th>简历得分</th><th>操作</th></tr></thead>
        <tbody>
          <tr v-for="s in students" :key="s.id">
            <td>{{ s.real_name || s.username }}</td>
            <td>{{ s.resume_score }}</td>
            <td class="actions">
              <button type="button" class="btn-secondary" @click="showAiReference(s.id)">AI参考</button>
              <button type="button" class="btn-primary" @click="selectStudent(s)">打分</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card ai-box" v-if="aiRef">
      <h4>AI 面试参考</h4>
      <pre>{{ aiRef }}</pre>
    </div>

    <div class="card form-box" v-if="selected">
      <h4>为 {{ selected.real_name || selected.username }} 打分</h4>
      <div class="form-grid">
        <label class="form-item" for="expression">
          <span>表达能力</span>
          <input id="expression" class="input" type="number" v-model.number="form.expression_score" min="0" max="100" />
        </label>
        <label class="form-item" for="knowledge">
          <span>专业知识</span>
          <input id="knowledge" class="input" type="number" v-model.number="form.knowledge_score" min="0" max="100" />
        </label>
        <label class="form-item" for="adaptability">
          <span>应变能力</span>
          <input id="adaptability" class="input" type="number" v-model.number="form.adaptability_score" min="0" max="100" />
        </label>
        <label class="form-item" for="professionalism">
          <span>职业素养</span>
          <input id="professionalism" class="input" type="number" v-model.number="form.professionalism_score" min="0" max="100" />
        </label>
        <label class="form-item full" for="comment">
          <span>评语</span>
          <textarea id="comment" class="input" v-model="form.comment" rows="3"></textarea>
        </label>
      </div>
      <div class="form-actions">
        <button class="btn-primary" @click="submit">提交</button>
        <button type="button" class="btn-secondary" @click="selected = null; aiRef = ''">取消</button>
      </div>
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
.page-title { font-size: 1.75rem; font-weight: 700; color: #1a1a2e; margin-bottom: 1.5rem; }
.actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
.ai-box { margin-top: 1.5rem; }
.ai-box h4 { margin-bottom: 0.75rem; color: #1a1a2e; }
.ai-box pre { white-space: pre-wrap; background: #f8fafc; padding: 1rem; border-radius: 12px; color: #334155; max-height: 400px; overflow-y: auto; }
.form-box { margin-top: 1.5rem; }
.form-box h4 { margin-bottom: 1rem; color: #1a1a2e; }
.form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; }
.form-item { display: flex; flex-direction: column; gap: 0.3rem; }
.form-item span { font-size: 0.9rem; color: #555; font-weight: 500; }
.form-item.full { grid-column: 1 / -1; }
.form-actions { display: flex; gap: 0.8rem; margin-top: 1.2rem; }
@media (max-width: 600px) {
  .form-grid { grid-template-columns: 1fr; }
}
</style>
