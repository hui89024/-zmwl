import { db } from '../db.js'

/**
 * 从数据库获取提示词并渲染变量
 * @param {string} promptKey - 提示词标识
 * @param {object} variables - 变量对象 { variableName: value }
 * @returns {object} { systemPrompt, userPrompt, modelParams }
 */
export async function getPrompt(promptKey, variables = {}) {
  try {
    const prompt = await db.prepare(`
      SELECT * FROM ai_prompts WHERE prompt_key = $1 AND is_enabled = TRUE
    `).get(promptKey)

    if (!prompt) {
      // 使用硬编码默认提示词
      return getDefaultPrompt(promptKey, variables)
    }

    // 解析JSON字段
    const vars = typeof prompt.variables === 'string'
      ? JSON.parse(prompt.variables)
      : (prompt.variables || [])

    const modelParams = typeof prompt.model_params === 'string'
      ? JSON.parse(prompt.model_params)
      : (prompt.model_params || {})

    // 替换变量 ${variableName}
    let userPrompt = prompt.user_prompt || ''
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = new RegExp(`\\$\\{${key}\\}`, 'g')
      userPrompt = userPrompt.replace(placeholder, value || '')
    }

    // 处理未替换的变量（设为空字符串）
    for (const varName of vars) {
      const placeholder = new RegExp(`\\$\\{${varName}\\}`, 'g')
      userPrompt = userPrompt.replace(placeholder, variables[varName] || '')
    }

    return {
      systemPrompt: prompt.system_prompt || '',
      userPrompt: userPrompt,
      modelParams: modelParams
    }
  } catch (err) {
    console.error('Get prompt error:', err)
    // 出错时使用默认提示词
    return getDefaultPrompt(promptKey, variables)
  }
}

/**
 * 获取默认提示词（硬编码）
 * @param {string} key - 提示词标识
 * @param {object} variables - 变量对象
 * @returns {object} { systemPrompt, userPrompt, modelParams }
 */
function getDefaultPrompt(key, variables = {}) {
  const defaults = {
    resume_evaluate: {
      systemPrompt: '',
      userPrompt: `你是一位资深HR专家，负责评估学生求职简历。请根据以下简历内容，从多个维度进行专业评估。

## 评估维度（总分100分）

### 1. 基本信息与结构（15分）
- 简历格式是否规范、清晰
- 信息是否完整（姓名、联系方式、教育背景）
- 整体结构是否合理

### 2. 教育背景（15分）
- 学校层次与专业相关性
- GPA/排名/奖学金等亮点
- 学术成就与岗位匹配度

### 3. 实习/实践经验（25分）
- 实习经历的质量和相关性
- 工作内容的具体程度（是否量化成果）
- 能力提升与岗位匹配度

### 4. 技能与特长（20分）
- 专业技能与岗位要求匹配度
- 技能证书、语言能力等
- 技能的广度和深度

### 5. 项目/校园活动（15分）
- 项目经历的含金量
- 担任角色与贡献度
- 成果与影响力

### 6. 自我评价与潜力（10分）
- 自我认知是否清晰
- 职业规划是否明确
- 发展潜力评估

---

## 简历内容：
${variables.resumeText || ''}

## 输出要求：
请返回JSON格式：
{
  "score": 85,
  "dimensions": {
    "basic": 12,
    "education": 13,
    "experience": 22,
    "skills": 16,
    "projects": 12,
    "potential": 10
  },
  "strengths": "优点1；优点2；优点3",
  "weaknesses": "不足1；不足2；不足3",
  "reason": "综合评价理由"
}`,
      modelParams: { max_tokens: 1024 }
    },

    resume_re_evaluate: {
      systemPrompt: '',
      userPrompt: `你是一位资深HR专家，负责评估学生修改后的求职简历，并与之前的评分进行对比分析。

## 上次评分概况
- 上次总分：${variables.previousScore || '60'}分
- 上次评价：${variables.previousReason || '无'}

## 本次评估维度（总分100分）：

### 1. 基本信息与结构（15分）
### 2. 教育背景（15分）
### 3. 实习/实践经验（25分）
### 4. 技能与特长（20分）
### 5. 项目/校园活动（15分）
### 6. 自我评价与潜力（10分）

---

## 本次简历内容：
${variables.resumeText || ''}

## 评分原则：
1. 本次评分应基于本次简历的实际内容
2. 如果简历内容确实有改进时，才应提高对应维度的分数
3. 重点关注哪些方面确实改进了

## 输出要求：
请返回JSON格式：
{
  "score": 85,
  "improved": true,
  "improvement": "具体改进了什么",
  "dimensions": {
    "basic": 12,
    "education": 13,
    "experience": 22,
    "skills": 16,
    "projects": 12,
    "potential": 10
  },
  "newStrengths": "本次新增的亮点",
  "remainingIssues": "仍未改进的问题",
  "newIssues": "本次新出现的问题",
  "reason": "本次评分综合理由"
}`,
      modelParams: { max_tokens: 1024 }
    },

    resume_modification: {
      systemPrompt: '你是一位亲切的大学生就业指导老师，专门帮助学生改进简历。说话要像朋友一样，用学生能听懂的大白话。',
      userPrompt: `请阅读下面这份学生简历，给出2-3条具体、可操作的修改建议。

【简历内容】
${variables.resumeText || ''}

【输出要求】
1. 每条建议聚焦一个具体问题（如实习经历描述太笼统、技能部分不够具体等）
2. 给出具体可操作的改进方法，最好带例子
3. 用朋友聊天的大白话，像面对面指导学生一样
4. 每条建议控制在25字以内
5. 不同建议用换行分隔
6. 不要出现"该生"、"建议"等书面语，直接说问题

【示例风格】
"实习经历写得有点笼统，试试用数字说话，比如'协助处理了100多份客户资料'"
"技能部分可以具体点，别只写'熟悉Office'，改成'能用Excel做数据透视表'"
"缺少项目成果描述，加上你具体解决了什么问题、达成什么效果"

请直接输出修改建议，不要多余解释：`,
      modelParams: { max_tokens: 200, temperature: 0.7 }
    },

    resume_simple_comment: {
      systemPrompt: '你是一位亲切的大学生就业指导老师，说话要像朋友一样自然真诚，用学生能听懂的大白话。',
      userPrompt: `请阅读下面这份学生简历，用一句话给出评价。

【简历内容】
${variables.resumeText || ''}

【输出要求】
1. 控制在30个字以内，一句话说完
2. 用朋友聊天的大白话，真诚自然，像面对面说话
3. 如果简历有亮点，具体夸一个（如"实习经历写得很详实，能看出你真的干过活"）
4. 如果有不足，温和指出并鼓励（如"整体不错，技能部分可以再丰富点~"）
5. 不要出现"该生"、"此简历"、"求职者"等书面语，直接说"你"
6. 可以带一点情感，让学生感受到鼓励

【示例风格】
"实习经历写得很具体，能看出你真的干过活，继续加油！"
"整体结构挺清晰的，技能部分可以再加些具体内容~"
"教育背景不错，实习经历可以多写点具体成果"

请直接输出一句话评价，不要多余解释：`,
      modelParams: { max_tokens: 100, temperature: 0.7 }
    },

    job_match: {
      systemPrompt: '',
      userPrompt: `你是一位资深 HR，请根据以下简历和岗位信息评估匹配度。

简历：
${variables.resumeText || ''}

岗位：${variables.jobTitle || ''}
要求：${variables.jobRequirements || '无特殊要求'}

请评估简历与岗位的匹配程度，并给出是否建议通过。
请以 JSON 格式返回：
{
  "match_score": 85,
  "suggestion": "简历与岗位要求高度匹配，建议通过",
  "pass_recommendation": true
}`,
      modelParams: { max_tokens: 256 }
    },

    interview_reference: {
      systemPrompt: '',
      userPrompt: `你是一位面试官。请根据以下简历和岗位信息，生成面试参考：

简历：
${variables.resumeText || ''}

岗位：${variables.jobTitle || ''}
要求：${variables.jobRequirements || ''}

请提供：
1）推荐提问方向
2）评价参考要点`,
      modelParams: { max_tokens: 600 }
    },

    interview_comment: {
      systemPrompt: '',
      userPrompt: `你是一位资深面试官。请根据以下面试打分，生成一段专业、简洁的面试评语。

面试得分：
- 表达能力（满分20）：${variables.expressionScore || '0'}分
- 专业知识（满分30）：${variables.knowledgeScore || '0'}分
- 应变能力（满分30）：${variables.adaptabilityScore || '0'}分
- 职业素养（满分20）：${variables.professionalismScore || '0'}分

要求：
1. 字数控制在50-100字之间
2. 不要包含具体分数
3. 语言客观专业，突出优点和不足

请直接给出评语。`,
      modelParams: { max_tokens: 300 }
    },

    final_feedback: {
      systemPrompt: '',
      userPrompt: `你是一位职业导师。请根据学生的整体表现生成综合评价。

- 简历得分：${variables.resumeScore || '0'}分
- 面试得分：${variables.interviewScore || '0'}分
- 投递岗位：${variables.jobTitles || ''}

请生成一段综合评价和改进建议，帮助学生了解自己的优势和不足。`,
      modelParams: { max_tokens: 600 }
    }
  }

  const defaultPrompt = defaults[key]
  if (!defaultPrompt) {
    return {
      systemPrompt: '',
      userPrompt: '',
      modelParams: { max_tokens: 1024 }
    }
  }

  return defaultPrompt
}

/**
 * 获取提示词变量列表
 * @param {string} promptKey - 提示词标识
 * @returns {array} 变量名数组
 */
export async function getPromptVariables(promptKey) {
  try {
    const prompt = await db.prepare(`
      SELECT variables FROM ai_prompts WHERE prompt_key = $1
    `).get(promptKey)

    if (!prompt) {
      return getDefaultVariables(promptKey)
    }

    return typeof prompt.variables === 'string'
      ? JSON.parse(prompt.variables)
      : (prompt.variables || [])
  } catch (err) {
    return getDefaultVariables(promptKey)
  }
}

/**
 * 获取默认变量列表
 * @param {string} key - 提示词标识
 * @returns {array} 变量名数组
 */
function getDefaultVariables(key) {
  const variables = {
    resume_evaluate: ['resumeText'],
    resume_re_evaluate: ['resumeText', 'previousScore', 'previousReason'],
    resume_modification: ['resumeText'],
    resume_simple_comment: ['resumeText'],
    job_match: ['resumeText', 'jobTitle', 'jobRequirements'],
    interview_reference: ['resumeText', 'jobTitle', 'jobRequirements'],
    interview_comment: ['expressionScore', 'knowledgeScore', 'adaptabilityScore', 'professionalismScore'],
    final_feedback: ['resumeScore', 'interviewScore', 'jobTitles']
  }

  return variables[key] || []
}
