<template>
  <div class="help-page">
    <h2 class="page-title">使用帮助</h2>

    <div class="help-card">
      <h3 class="section-title">一、系统简介</h3>
      <p class="intro-text">
        "职面未来"面试官端用于查看面试评分成绩，帮助完成就业模拟教学任务。
      </p>
    </div>

    <div class="help-card">
      <h3 class="section-title">二、功能模块</h3>

      <div class="module-item">
        <h4>1. 面试成绩</h4>
        <p><strong>查看内容：</strong></p>
        <ul>
          <li>学生基本信息</li>
          <li>投递岗位信息</li>
          <li>四维度面试评分详情</li>
          <li>面试总分</li>
          <li>面试时间</li>
        </ul>
        <p><strong>筛选功能：</strong></p>
        <ul>
          <li>按学生姓名搜索</li>
          <li>按岗位名称搜索</li>
        </ul>
        <p><strong>排序功能：</strong></p>
        <ul>
          <li>点击列标题可升序/降序排列</li>
          <li>支持按姓名、岗位、公司、各项评分、总分、时间排序</li>
        </ul>
        <p><strong>导出功能：</strong></p>
        <ul>
          <li>点击【导出成绩】按钮可导出当前筛选结果为 CSV 文件</li>
        </ul>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">三、面试评分标准</h3>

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

    <div class="help-card">
      <h3 class="section-title">四、常见问题</h3>

      <div class="qa-item">
        <p class="question">Q1: 面试官和教师的权限有什么区别？</p>
        <p class="answer">
          面试官拥有教师的部分功能权限，包括：<br>
          - 查看分配给自己的学生<br>
          - 进行面试评分<br>
          - 查看面试成绩<br>
          主要区别是面试官通常不需要进行简历复核操作。
        </p>
      </div>

      <div class="qa-item">
        <p class="question">Q2: 如何分配面试学生？</p>
        <p class="answer">请让管理员在后台将学生分配给您。</p>
      </div>

      <div class="qa-item">
        <p class="question">Q3: 可以修改已保存的评分吗？</p>
        <p class="answer">目前不支持修改已保存的评分，请确认后再提交。</p>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">五、技术支持</h3>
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

  .standard-levels {
    gap: 0.375rem;
  }

  .level {
    font-size: 0.8rem;
    padding: 0.25rem 0.5rem;
  }
}
</style>
