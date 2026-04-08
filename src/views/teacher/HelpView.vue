<template>
  <div class="help-page">
    <h2 class="page-title">使用帮助</h2>

    <div class="help-card">
      <h3 class="section-title">一、系统简介</h3>
      <p class="intro-text">
        "职面未来"教师端用于管理学生简历投递、进行面试评分和查看成绩，帮助教师高效完成就业模拟教学任务。
      </p>
    </div>

    <div class="help-card">
      <h3 class="section-title">二、功能模块</h3>

      <div class="module-item">
        <h4>1. 投递复核</h4>
        <p><strong>筛选数据：</strong></p>
        <ul>
          <li>搜索学生：按学生姓名筛选</li>
          <li>搜索岗位：按岗位名称筛选</li>
          <li>搜索公司：按公司名称筛选</li>
          <li>审核状态：待审核/建议通过/建议不通过/全部</li>
        </ul>
        <p><strong>审核操作：</strong></p>
        <ul>
          <li>点击【查看简历】按钮可在线预览PDF简历</li>
          <li>点击【通过】按钮 → 弹出修改简历成绩窗口 → 可修改简历评分 → 点击【确认通过】</li>
          <li>点击【不通过】按钮 → 确认后直接进入未通过状态</li>
        </ul>
        <p><strong>批量操作：</strong></p>
        <ul>
          <li>勾选需要批量操作的记录</li>
          <li>点击【批量通过】或【批量拒绝】</li>
          <li>确认操作</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>2. 面试评分</h4>
        <p><strong>评分维度：</strong></p>
        <div class="score-dimension">
          <div class="dimension-item">
            <span class="dimension-name">表达能力</span>
            <span class="dimension-score">满分20分</span>
            <span class="dimension-desc">表达流畅、逻辑清晰</span>
          </div>
          <div class="dimension-item">
            <span class="dimension-name">专业知识</span>
            <span class="dimension-score">满分30分</span>
            <span class="dimension-desc">专业基础扎实、回答问题准确</span>
          </div>
          <div class="dimension-item">
            <span class="dimension-name">应变能力</span>
            <span class="dimension-score">满分30分</span>
            <span class="dimension-desc">问题处理得当、临场反应</span>
          </div>
          <div class="dimension-item">
            <span class="dimension-name">职业素养</span>
            <span class="dimension-score">满分20分</span>
            <span class="dimension-desc">态度端正、职业形象良好</span>
          </div>
        </div>
        <p><strong>评分流程：</strong></p>
        <ul>
          <li>在左侧选择学生</li>
          <li>点击【查看简历】预览简历</li>
          <li>输入四个维度得分</li>
          <li>点击【生成AI评语】</li>
          <li>可手动修改评语</li>
          <li>点击【保存成绩】提交</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>3. 成绩查看</h4>
        <p><strong>查看内容：</strong></p>
        <ul>
          <li>学生基本信息</li>
          <li>简历得分（AI评分，满分100）</li>
          <li>面试成绩（原始分，满分70）</li>
          <li>最终得分</li>
          <li>AI综合评价</li>
        </ul>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">三、评分标准参考</h3>

      <div class="standard-item">
        <h4>表达能力（满分20分）</h4>
        <div class="standard-levels">
          <span class="level excellent">优秀 18-20分</span>
          <span class="level good">良好 15-17分</span>
          <span class="level normal">一般 10-14分</span>
          <span class="level poor">待提高 0-9分</span>
        </div>
      </div>

      <div class="standard-item">
        <h4>专业知识（满分30分）</h4>
        <div class="standard-levels">
          <span class="level excellent">优秀 27-30分</span>
          <span class="level good">良好 21-26分</span>
          <span class="level normal">中等 15-20分</span>
          <span class="level poor">待提高 0-14分</span>
        </div>
      </div>

      <div class="standard-item">
        <h4>应变能力（满分30分）</h4>
        <div class="standard-levels">
          <span class="level excellent">优秀 27-30分</span>
          <span class="level good">良好 21-26分</span>
          <span class="level normal">中等 15-20分</span>
          <span class="level poor">待提高 0-14分</span>
        </div>
      </div>

      <div class="standard-item">
        <h4>职业素养（满分20分）</h4>
        <div class="standard-levels">
          <span class="level excellent">优秀 18-20分</span>
          <span class="level good">良好 15-17分</span>
          <span class="level normal">中等 10-14分</span>
          <span class="level poor">待提高 0-9分</span>
        </div>
      </div>
    </div>

    <!-- 简历评分与岗位匹配说明 -->
    <div class="help-card">
      <h3 class="section-title">四、简历评分与岗位匹配说明</h3>

      <!-- 简历评分 -->
      <div class="module-item">
        <h4>1. 简历评分</h4>
        <p><strong>评分流程：</strong></p>
        <p class="indent-text">学生上传简历后，系统自动调用AI进行评分，满分100分。</p>
        <p><strong>评分维度（由AI综合判断）：</strong></p>
        <table class="info-table">
          <thead>
            <tr>
              <th>维度</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>内容完整性</td>
              <td>简历信息是否完整（基本信息、教育背景、实习经历等）</td>
            </tr>
            <tr>
              <td>结构规范性</td>
              <td>简历排版是否清晰、层次是否分明</td>
            </tr>
            <tr>
              <td>表达准确性</td>
              <td>用词是否专业、描述是否准确</td>
            </tr>
            <tr>
              <td>相关性</td>
              <td>与求职方向的匹配程度</td>
            </tr>
          </tbody>
        </table>
        <div class="tips">
          <span class="tip-icon">💡</span>
          <span>注：AI默认扮演资深HR专家角色，会综合以上维度给出评分。</span>
        </div>
      </div>

      <!-- 岗位匹配评估 -->
      <div class="module-item">
        <h4>2. 岗位匹配评估</h4>
        <p><strong>评估流程：</strong></p>
        <p class="indent-text">学生投递岗位时，系统自动分析简历与岗位的匹配度。</p>
        <p><strong>评估维度（由AI综合判断）：</strong></p>
        <table class="info-table">
          <thead>
            <tr>
              <th>维度</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>技能匹配度</td>
              <td>简历中的技能是否满足岗位要求</td>
            </tr>
            <tr>
              <td>经验相关性</td>
              <td>实习/项目经历是否与岗位相关</td>
            </tr>
            <tr>
              <td>学历要求</td>
              <td>是否符合岗位学历要求</td>
            </tr>
            <tr>
              <td>综合适配性</td>
              <td>整体是否适合该岗位</td>
            </tr>
          </tbody>
        </table>
        <p><strong>评估结果：</strong></p>
        <ul>
          <li>匹配分数（0-100）：反映简历与岗位的契合程度</li>
          <li>AI建议：基于匹配度，AI给出"建议通过"或"建议不通过"</li>
        </ul>
      </div>

      <!-- 最终成绩计算 -->
      <div class="module-item">
        <h4>3. 最终成绩计算</h4>
        <p><strong>计算公式：</strong></p>
        <div class="formula-box">
          最终成绩 = 简历得分 × 30% + 面试成绩（满分70分）
        </div>
        <p><strong>成绩占比说明：</strong></p>
        <table class="info-table">
          <thead>
            <tr>
              <th>项目</th>
              <th>满分</th>
              <th>占比</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>简历得分</td>
              <td>100分</td>
              <td>30%</td>
            </tr>
            <tr>
              <td>面试成绩</td>
              <td>70分</td>
              <td>70%</td>
            </tr>
            <tr>
              <td>最终成绩</td>
              <td>100分</td>
              <td>100%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">五、常见问题</h3>

      <div class="qa-item">
        <p class="question">Q1: 为什么有些学生没有面试按钮？</p>
        <p class="answer">
          该学生已完成评分（显示"已评分"）<br>
          该学生简历审核未通过<br>
          该学生尚未投递简历
        </p>
      </div>

      <div class="qa-item">
        <p class="question">Q2: 面试评分后可以修改吗？</p>
        <p class="answer">目前不支持修改已保存的评分，请确认后再提交。</p>
      </div>

      <div class="qa-item">
        <p class="question">Q3: AI评语不满意怎么办？</p>
        <p class="answer">可以手动编辑评语内容，AI评语仅供参考。</p>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">六、技术支持</h3>
      <p>如有问题，请联系系统管理员。</p>
      <p class="version">系统版本：v1.0.9 | 最后更新：2026年</p>
    </div>
  </div>
</template>

<script setup>
</script>

<style scoped>
.help-page {
  max-width: 900px;
  margin: 0 auto;
}

.page-title {
  font-size: 1.75rem;
  font-weight: 700;
  color: #1a1a2e;
  margin-bottom: 1.5rem;
}

.help-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  border: 1px solid #e8eef4;
}

.section-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #1a1a2e;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 2px solid #22d3ee;
}

.intro-text {
  color: #4a5568;
  line-height: 1.8;
  font-size: 1rem;
}

.module-item {
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px dashed #e2e8f0;
}

.module-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.module-item h4 {
  font-size: 1.1rem;
  color: #0891b2;
  margin-bottom: 0.75rem;
  font-weight: 600;
}

.module-item p {
  color: #4a5568;
  line-height: 1.7;
  margin-bottom: 0.5rem;
}

.module-item ul {
  margin: 0.5rem 0;
  padding-left: 1.5rem;
  color: #4a5568;
}

.module-item li {
  margin-bottom: 0.25rem;
  line-height: 1.6;
}

.score-dimension {
  background: #f8fafc;
  border-radius: 12px;
  padding: 1rem;
  margin: 0.75rem 0;
}

.dimension-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e2e8f0;
}

.dimension-item:last-child {
  border-bottom: none;
}

.dimension-name {
  font-weight: 600;
  color: #1a1a2e;
  width: 80px;
}

.dimension-score {
  background: linear-gradient(135deg, #22d3ee 0%, #2dd4bf 100%);
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 50px;
  font-size: 0.85rem;
  font-weight: 500;
}

.dimension-desc {
  color: #64748b;
  font-size: 0.9rem;
}

.standard-item {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px dashed #e2e8f0;
}

.standard-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.standard-item h4 {
  font-size: 1rem;
  color: #1a1a2e;
  margin-bottom: 0.75rem;
  font-weight: 600;
}

.standard-levels {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.level {
  padding: 0.375rem 0.75rem;
  border-radius: 50px;
  font-size: 0.85rem;
  font-weight: 500;
}

.level.excellent {
  background: #dcfce7;
  color: #166534;
}

.level.good {
  background: #dbeafe;
  color: #1e40af;
}

.level.normal {
  background: #fef3c7;
  color: #92400e;
}

.level.poor {
  background: #fee2e2;
  color: #991b1b;
}

.indent-text {
  padding-left: 1rem;
  border-left: 3px solid #22d3ee;
  margin: 0.5rem 0 1rem 0;
}

.info-table {
  width: 100%;
  border-collapse: collapse;
  margin: 0.75rem 0;
  font-size: 0.9rem;
  background: #f8fafc;
  border-radius: 8px;
  overflow: hidden;
}

.info-table thead {
  background: linear-gradient(135deg, #22d3ee 0%, #2dd4bf 100%);
}

.info-table th {
  color: white;
  font-weight: 600;
  padding: 0.75rem 1rem;
  text-align: left;
}

.info-table td {
  padding: 0.625rem 1rem;
  border-bottom: 1px solid #e2e8f0;
  color: #4a5568;
}

.info-table tr:last-child td {
  border-bottom: none;
}

.info-table tr:hover td {
  background: #f1f5f9;
}

.formula-box {
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.1) 0%, rgba(45, 212, 191, 0.1) 100%);
  padding: 1rem 1.5rem;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  color: #0891b2;
  text-align: center;
  margin: 0.75rem 0;
}

.tips {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: #fff3cd;
  border: 1px solid #f59e0b;
  border-radius: 8px;
  padding: 0.75rem 1rem;
  margin-top: 0.75rem;
  font-size: 0.9rem;
  color: #92400e;
}

.tip-icon {
  font-size: 1.1rem;
}

.qa-item {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px dashed #e2e8f0;
}

.qa-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.question {
  font-weight: 600;
  color: #1a1a2e;
  margin-bottom: 0.5rem;
}

.answer {
  color: #4a5568;
  line-height: 1.7;
}

.version {
  color: #94a3b8;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

@media (max-width: 768px) {
  .help-page {
    padding: 0 0.5rem;
  }

  .page-title {
    font-size: 1.5rem;
    margin-bottom: 1rem;
  }

  .help-card {
    padding: 1rem;
    border-radius: 12px;
  }

  .section-title {
    font-size: 1.1rem;
  }

  .dimension-item {
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .dimension-name {
    width: auto;
  }

  .standard-levels {
    gap: 0.375rem;
  }

  .level {
    font-size: 0.8rem;
    padding: 0.25rem 0.5rem;
  }
}
</style>
