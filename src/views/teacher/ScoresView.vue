<template>
  <div>
    <h2 class="page-title">学生成绩</h2>
    <div class="card">
      <table class="data-table">
        <thead>
          <tr>
            <th class="rank-col">序号</th>
            <th>姓名</th>
            <th>简历分</th>
            <th>面试平均分</th>
            <th>综合成绩</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(s, index) in scores" :key="s.student_id">
            <td class="rank-col">{{ index + 1 }}</td>
            <td>{{ s.real_name || s.username }}</td>
            <td>
              <div class="editable-cell">
                <template v-if="editingId === s.student_id">
                  <input
                    type="number"
                    v-model.number="editValue"
                    class="edit-input"
                    min="0"
                    max="100"
                    @blur="saveEdit(s)"
                    @keyup.enter="saveEdit(s)"
                    @keyup.esc="cancelEdit"
                    ref="editInput"
                  />
                  <span class="edit-hint">回车保存</span>
                </template>
                <template v-else>
                  <span class="score-text">{{ formatScore(s.resume_score) }}</span>
                  <button class="btn-edit" @click="startEdit(s)">编辑</button>
                </template>
              </div>
            </td>
            <td>{{ formatScore(s.interview_avg_score) }}</td>
            <td><strong class="final-score">{{ formatScore(s.final_score) }}</strong></td>
          </tr>
          <tr v-if="scores.length === 0">
            <td colspan="5" class="empty-cell">暂无成绩数据</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import request from '../../utils/request.js'

const scores = ref([])
const editingId = ref(null)
const editValue = ref(0)
const editInput = ref(null)

function formatScore(value) {
  if (value === null || value === undefined) return '-'
  return Number(value).toFixed(2)
}

onMounted(async () => { scores.value = await request.get('/api/scores') })

function startEdit(student) {
  editingId.value = student.student_id
  editValue.value = student.resume_score || 0
  nextTick(() => {
    editInput.value?.focus()
    editInput.value?.select()
  })
}

function cancelEdit() {
  editingId.value = null
  editValue.value = 0
}

async function saveEdit(student) {
  if (editValue.value < 0 || editValue.value > 100) {
    alert('评分必须在 0-100 之间')
    return
  }

  try {
    await request.put(`/api/scores/${student.student_id}/resume-score`, {
      resume_score: editValue.value
    })

    // 更新本地数据
    student.resume_score = editValue.value

    // 重新加载以获取更新的综合成绩
    scores.value = await request.get('/api/scores')

    editingId.value = null
  } catch (error) {
    const msg = error.response?.data?.message || '保存失败'
    alert(msg)
  }
}
</script>

<style scoped>
.page-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 15px; }

/* 卡片容器 */
.card {
  border: 1px solid #e6e6e6;
  border-radius: 2px;
  background: #fff;
  overflow: hidden;
}

/* layui-table 风格表格样式 */
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  color: #333;
  background-color: #fff;
}

.data-table thead {
  background-color: #f2f2f2;
}

.data-table th {
  padding: 9px 15px;
  text-align: left;
  font-weight: 600;
  border: 1px solid #e6e6e6;
  color: #333;
  white-space: nowrap;
}

.data-table td {
  padding: 9px 15px;
  border: 1px solid #e6e6e6;
  line-height: 20px;
}

.data-table tbody tr:hover {
  background-color: #f2f2f2;
}

/* 序号列 */
.rank-col {
  width: 50px;
  text-align: center;
}

/* 可编辑单元格 */
.editable-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.score-text {
  display: inline-block;
  min-width: 40px;
}

.edit-input {
  width: 60px;
  padding: 4px 8px;
  border: 1px solid #009688;
  border-radius: 2px;
  font-size: 13px;
  text-align: center;
}

.edit-hint {
  font-size: 11px;
  color: #999;
}

.btn-edit {
  padding: 2px 8px;
  font-size: 12px;
  color: #1e9fff;
  background: none;
  border: 1px solid #1e9fff;
  border-radius: 2px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
}

.data-table tbody tr:hover .btn-edit {
  opacity: 1;
}

.btn-edit:hover {
  background: #1e9fff;
  color: #fff;
}

/* 综合成绩 */
.final-score {
  color: #009688;
  font-weight: 700;
}

/* 空数据 */
.empty-cell {
  text-align: center;
  color: #999;
  padding: 40px 15px;
}
</style>
