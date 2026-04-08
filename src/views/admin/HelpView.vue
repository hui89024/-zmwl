<template>
  <div class="help-page">
    <h2 class="page-title">使用帮助</h2>

    <div class="help-card">
      <h3 class="section-title">一、系统简介</h3>
      <p class="intro-text">
        "职面未来"管理员端用于系统整体管理，包括用户管理、岗位管理、成绩总览、AI配置和系统设置等功能。
      </p>
    </div>

    <div class="help-card">
      <h3 class="section-title">二、功能模块</h3>

      <div class="module-item">
        <h4>1. 用户管理</h4>
        <p><strong>添加用户：</strong></p>
        <ul>
          <li>点击【添加用户】按钮</li>
          <li>填写用户信息：用户名（必填，唯一）、密码（必填）、角色（必填）：学生/教师/管理员、姓名（可选）</li>
          <li>点击【确认】完成添加</li>
        </ul>
        <p><strong>编辑用户：</strong></p>
        <ul>
          <li>点击用户行后的【编辑】按钮</li>
          <li>修改需要更新的字段（密码留空表示不修改）</li>
          <li>点击【保存】完成修改</li>
        </ul>
        <p><strong>注意事项：</strong></p>
        <ul>
          <li>删除用户会同时删除关联的简历、投递、面试等数据</li>
          <li>管理员账号请谨慎删除</li>
          <li>用户名一旦创建不能修改</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>2. 岗位管理</h4>
        <p><strong>添加岗位：</strong></p>
        <ul>
          <li>点击【添加岗位】按钮</li>
          <li>填写岗位信息：岗位名称、公司名称、分类（技术/产品/运营/市场/其他）、工作地点、薪资范围、招聘人数、经验要求、学历要求、岗位描述、岗位要求</li>
          <li>点击【保存】完成发布</li>
        </ul>
        <p><strong>启用/停用：</strong></p>
        <ul>
          <li>点击【停用】按钮暂停岗位展示和投递</li>
          <li>点击【启用】按钮恢复岗位</li>
        </ul>
        <p><strong>注意事项：</strong></p>
        <ul>
          <li>岗位删除后，相关的投递记录也会被删除</li>
          <li>建议在招聘结束后停用岗位，而非直接删除</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>3. 成绩总览</h4>
        <p><strong>查看内容：</strong></p>
        <ul>
          <li>学生基本信息</li>
          <li>简历得分（AI评分，满分100）</li>
          <li>面试成绩（原始分，满分70）</li>
          <li>最终得分（简历30% + 面试70%）</li>
          <li>AI综合评价</li>
        </ul>
        <p><strong>导出功能：</strong></p>
        <ul>
          <li>支持导出成绩数据为Excel格式</li>
          <li>方便进行数据分析和存档</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>4. AI模型配置</h4>
        <p><strong>配置项说明：</strong></p>
        <div class="config-table">
          <div class="config-row">
            <span class="config-label">AI提供商</span>
            <span class="config-value">选择AI服务提供商（如：OpenAI / Anthropic）</span>
          </div>
          <div class="config-row">
            <span class="config-label">基础URL</span>
            <span class="config-value">API接口地址</span>
          </div>
          <div class="config-row">
            <span class="config-label">API密钥</span>
            <span class="config-value">服务商提供的密钥</span>
          </div>
          <div class="config-row">
            <span class="config-label">模型名称</span>
            <span class="config-value">使用的模型（如：gpt-4）</span>
          </div>
          <div class="config-row">
            <span class="config-label">温度参数</span>
            <span class="config-value">生成文本的随机性（范围0-1，建议0.7）</span>
          </div>
          <div class="config-row">
            <span class="config-label">最大Token</span>
            <span class="config-value">单次请求最大长度（建议2000）</span>
          </div>
        </div>
        <p><strong>操作说明：</strong></p>
        <ul>
          <li>【测试】按钮：验证API连接</li>
          <li>【设为默认】：该配置将用于系统的AI功能</li>
          <li>【编辑】/【删除】：管理已有配置</li>
        </ul>
      </div>

      <div class="module-item">
        <h4>5. 欢迎语配置</h4>
        <p><strong>操作步骤：</strong></p>
        <ul>
          <li>进入【欢迎语配置】页面</li>
          <li>在文本框中编辑欢迎语内容</li>
          <li>点击【保存】完成设置</li>
        </ul>
        <p><strong>显示效果：</strong></p>
        <ul>
          <li>用户每次登录后自动弹出欢迎弹窗</li>
          <li>同一会话期间只显示一次</li>
        </ul>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">三、系统维护</h3>

      <div class="maintenance-item">
        <h4>数据备份建议</h4>
        <ul>
          <li>定期导出成绩数据备份</li>
          <li>重要操作前备份用户数据</li>
          <li>建议每周进行一次完整备份</li>
        </ul>
      </div>

      <div class="maintenance-item">
        <h4>安全建议</h4>
        <ul>
          <li>定期修改管理员密码</li>
          <li>不要将管理员账号借给他人</li>
          <li>敏感操作前确认数据备份</li>
          <li>API密钥不要泄露</li>
        </ul>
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
      <h3 class="section-title">五、常见问题</h3>

      <div class="qa-item">
        <p class="question">Q1: 如何重置学生密码？</p>
        <p class="answer">
          进入【用户管理】页面 → 找到该学生 → 点击【编辑】 → 设置新密码 → 点击【保存】 → 通知学生使用新密码登录
        </p>
      </div>

      <div class="qa-item">
        <p class="question">Q2: AI功能无法使用怎么办？</p>
        <p class="answer">
          检查【AI模型配置】是否正确<br>
          点击【测试】按钮验证连接<br>
          检查API密钥是否有效<br>
          检查网络连接是否正常
        </p>
      </div>

      <div class="qa-item">
        <p class="question">Q3: 岗位投递人数已满还能增加吗？</p>
        <p class="answer">可以！编辑岗位修改招聘人数，修改后立即生效。</p>
      </div>
    </div>

    <div class="help-card">
      <h3 class="section-title">六、技术支持</h3>
      <p>如有问题，请联系技术支持系统开发者。</p>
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

.config-table {
  background: #f8fafc;
  border-radius: 12px;
  overflow: hidden;
  margin: 0.75rem 0;
}

.config-row {
  display: flex;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e2e8f0;
}

.config-row:last-child {
  border-bottom: none;
}

.config-label {
  font-weight: 600;
  color: #1a1a2e;
  width: 100px;
  flex-shrink: 0;
}

.config-value {
  color: #4a5568;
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

.maintenance-item {
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px dashed #e2e8f0;
}

.maintenance-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.maintenance-item h4 {
  font-size: 1rem;
  color: #1a1a2e;
  margin-bottom: 0.75rem;
  font-weight: 600;
}

.maintenance-item ul {
  margin: 0.5rem 0;
  padding-left: 1.5rem;
  color: #4a5568;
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

  .config-row {
    flex-direction: column;
    gap: 0.25rem;
  }

  .config-label {
    width: auto;
  }
}
</style>
