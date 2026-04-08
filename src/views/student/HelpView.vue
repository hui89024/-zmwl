<template>
  <div class="help-page">
    <h2 class="page-title">使用帮助</h2>

    <div class="help-card">
      <h3 class="section-title">一、系统简介</h3>
      <p class="intro-text">
        "职面未来"是一款就业模拟系统，帮助学生体验完整的求职流程：简历制作与AI评分、岗位浏览与投递、面试环节与反馈、综合成绩评定。
      </p>
    </div>

    <div class="help-card">
      <h3 class="section-title">二、功能模块</h3>

      <div class="module-item">
        <h4>1. 简历管理</h4>
        <p><strong>操作步骤：</strong></p>
        <ul>
          <li>点击左侧导航栏【简历管理】</li>
          <li>点击【选择文件】，选择PDF格式的简历</li>
          <li>点击【上传简历】完成上传</li>
          <li>系统自动进行AI评分（满分100分）</li>
          <li>可查看简历评分结果和AI评价</li>
        </ul>
        <p><strong>注意事项：</strong></p>
        <ul>
          <li>只支持PDF格式文件</li>
          <li>建议简历内容完整，以便获得更准确的AI评分</li>
          <li>每人只能有一份有效简历</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>2. 岗位广场</h4>
        <p><strong>操作步骤：</strong></p>
        <ul>
          <li>点击左侧导航栏【岗位广场】</li>
          <li>使用搜索框或分类筛选岗位</li>
          <li>浏览岗位卡片，查看岗位名称、公司、薪资、招聘人数</li>
          <li>点击【投递简历】按钮进行投递</li>
        </ul>
        <p><strong>投递限制：</strong></p>
        <ul>
          <li>最大投递数：每人最多5个岗位</li>
          <li>满员限制：岗位满员后无法投递</li>
          <li>简历要求：投递前必须先上传简历</li>
        </ul>
        <div class="tips">
          <span class="tip-icon">💡</span>
          <span>温馨提示：岗位列表内的岗位信息均为模拟信息，切勿带入现实！</span>
        </div>
      </div>

      <div class="module-item">
        <h4>3. 我的投递</h4>
        <p><strong>状态说明：</strong></p>
        <ul>
          <li>待审核：等待教师审核</li>
          <li>建议通过/建议不通过：AI审核建议</li>
          <li>已通过：进入面试环节</li>
          <li>未通过：该岗位投递未成功</li>
          <li>已撤回：主动取消投递</li>
        </ul>
        <p><strong>撤回说明：</strong></p>
        <ul>
          <li>只有"待审核"状态的投递可以撤回</li>
          <li>已通过/未通过的投递无法撤回</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>4. 成绩查询</h4>
        <p><strong>成绩构成：</strong></p>
        <div class="score-table">
          <div class="score-row">
            <span class="score-label">简历得分</span>
            <span class="score-value">100分</span>
            <span class="score-percent">占比30%</span>
          </div>
          <div class="score-row">
            <span class="score-label">面试成绩</span>
            <span class="score-value">70分</span>
            <span class="score-percent">占比70%</span>
          </div>
          <div class="score-row total">
            <span class="score-label">最终得分</span>
            <span class="score-value">100分</span>
            <span class="score-percent">占比100%</span>
          </div>
        </div>
        <p class="formula"><strong>计算公式：</strong>最终得分 = 简历得分 × 0.3 + 面试成绩</p>
      </div>
    </div>

    <!-- 简历评分与岗位匹配说明 -->
    <div class="help-card">
      <h3 class="section-title">三、简历评分与岗位匹配说明</h3>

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

      <!-- 面试评分 -->
      <div class="module-item">
        <h4>3. 面试评分</h4>
        <p>面试由教师手动评分，满分70分。面试原始成绩×0.7=加权成绩。</p>
        <table class="info-table">
          <thead>
            <tr>
              <th>维度</th>
              <th>满分</th>
              <th>评分要点</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>表达能力</td>
              <td>20分</td>
              <td>表达流畅、逻辑清晰</td>
            </tr>
            <tr>
              <td>专业知识</td>
              <td>30分</td>
              <td>专业基础扎实、回答准确</td>
            </tr>
            <tr>
              <td>应变能力</td>
              <td>30分</td>
              <td>问题处理得当、临场反应好</td>
            </tr>
            <tr>
              <td>职业素养</td>
              <td>20分</td>
              <td>态度端正、职业形象良好</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 最终成绩计算 -->
      <div class="module-item">
        <h4>4. 最终成绩计算</h4>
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
      <h3 class="section-title">四、常见问题</h3>

      <div class="qa-item">
        <p class="question">Q1: 为什么无法投递简历？</p>
        <p class="answer">
          检查是否已上传简历<br>
          检查投递数量是否已达上限（每人最多5个）<br>
          检查该岗位是否已满员
        </p>
      </div>

      <div class="qa-item">
        <p class="question">Q2: 如何修改已上传的简历？</p>
        <p class="answer">
          进入【简历管理】页面 → 点击【重新上传】按钮 → 选择新的简历文件上传
        </p>
      </div>

      <div class="qa-item">
        <p class="question">Q3: 成绩如何计算？</p>
        <p class="answer">
          简历得分：AI根据简历内容自动评分<br>
          面试成绩：教师面试打分（四个维度）<br>
          最终得分：系统自动加权计算
        </p>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">五、技术支持</h3>
      <p>如有问题，请联系系统管理员或技术支持团队。</p>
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

.score-table {
  background: #f8fafc;
  border-radius: 8px;
  overflow: hidden;
  margin: 0.75rem 0;
}

.score-row {
  display: flex;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e2e8f0;
}

.score-row:last-child {
  border-bottom: none;
}

.score-row.total {
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.1) 0%, rgba(45, 212, 191, 0.1) 100%);
  font-weight: 600;
}

.score-label {
  flex: 1;
  color: #4a5568;
}

.score-value {
  width: 80px;
  text-align: center;
  color: #1a1a2e;
  font-weight: 500;
}

.score-percent {
  width: 80px;
  text-align: right;
  color: #0891b2;
}

.formula {
  background: #f0f9ff;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  font-size: 0.95rem;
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

  .module-item h4 {
    font-size: 1rem;
  }

  .score-row {
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .score-label {
    width: 100%;
  }

  .score-value,
  .score-percent {
    width: auto;
    text-align: left;
  }
}
</style>
