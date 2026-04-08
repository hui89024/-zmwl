import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { db } from '../db.js'

const apiKey = process.env.ANTHROPIC_API_KEY
const client = apiKey ? new Anthropic({ apiKey }) : null

export async function evaluateResume(text) {
  const config = await getActiveConfig()
  if (!config) return { score: 60, reason: 'AI not configured', dimensions: {} }

  try {
    const prompt = `你是一位资深HR专家，负责评估学生求职简历。请根据以下简历内容，从多个维度进行专业评估。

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
${text.slice(0, 4000)}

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
}`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 1024,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { score: 60, reason: 'AI evaluation failed', dimensions: {} }
      return parseResumeResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 1024,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { score: 60, reason: 'AI evaluation failed', dimensions: {} }
      return parseResumeResponse(textContent)
    }
  } catch (err) {
    return { score: 60, reason: 'AI evaluation failed: ' + err.message, dimensions: {} }
  }
}

// 二次评分（修改后重新评分）
export async function reEvaluateResume(text, previousScore, previousReason, previousDimensions) {
  const config = await getActiveConfig()
  if (!config) return { score: 60, reason: 'AI not configured', improved: false, dimensions: {} }

  // 构建上次维度的描述
  let previousDimensionsStr = ''
  if (previousDimensions) {
    previousDimensionsStr = `
## 上次详细维度评分（满分100分）
- 基本信息与结构：${previousDimensions.basic || '?'}/15分
- 教育背景：${previousDimensions.education || '?'}/15分
- 实习/实践经验：${previousDimensions.experience || '?'}/25分
- 技能与特长：${previousDimensions.skills || '?'}/20分
- 项目/校园活动：${previousDimensions.projects || '?'}/15分
- 自我评价与潜力：${previousDimensions.potential || '?'}/10分`
  }

  try {
    const prompt = `你是一位资深HR专家，负责评估学生修改后的求职简历，并与之前的评分进行对比分析。

## 上次评分概况
- 上次总分：${previousScore}分${previousDimensionsStr}
- 上次评价：${previousReason || '无'}

## 本次评估维度（总分100分）：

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

## 本次简历内容：
${text.slice(0, 4000)}

## 评分原则：
1. 本次评分应基于本次简历的实际内容，独立评估每个维度
2. 如果简历内容与上次相同，分数应保持一致
3. 只有当简历内容确实有改进时，才应提高对应维度的分数
4. 如果简历内容有缺失或错误，应适当降低对应维度分数
5. 重点关注哪些方面确实改进了，哪些方面退步了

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
}`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 1024,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { score: 60, reason: 'AI evaluation failed', improved: false, dimensions: {} }
      return parseReEvaluateResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 1024,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { score: 60, reason: 'AI evaluation failed', improved: false, dimensions: {} }
      return parseReEvaluateResponse(textContent)
    }
  } catch (err) {
    return { score: 60, reason: 'AI evaluation failed: ' + err.message, improved: false, dimensions: {} }
  }
}

export async function generateInterviewReference(resumeText, job) {
  const config = await getActiveConfig()
  if (!config) return 'AI not configured'

  try {
    const prompt = `你是一位面试官。请根据以下简历和岗位信息，生成面试参考：1）推荐提问方向；2）评价参考要点。\n\n简历：\n${resumeText.slice(0, 2000)}\n\n岗位：${job.title}\n要求：${job.requirements}`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 600,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text || 'AI evaluation failed'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 600,
        temperature: config.temperature
      })
      return response.choices?.[0]?.message?.content || 'AI evaluation failed'
    }
  } catch (err) {
    return 'AI evaluation failed: ' + err.message
  }
}

export async function generateFinalFeedback(resumeScore, interview, jobTitles) {
  const config = await getActiveConfig()
  if (!config) return 'AI not configured'

  try {
    const prompt = `你是一位职业导师。学生简历得分 ${resumeScore}，面试维度得分：表达能力 ${interview.expression_score}，专业知识 ${interview.knowledge_score}，应变能力 ${interview.adaptability_score}，职业素养 ${interview.professionalism_score}。投递岗位包括：${jobTitles.join('、')}。请生成一段综合评价和改进建议。`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 600,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text || 'AI evaluation failed'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 600,
        temperature: config.temperature
      })
      return response.choices?.[0]?.message?.content || 'AI evaluation failed'
    }
  } catch (err) {
    return 'AI evaluation failed: ' + err.message
  }
}

export async function evaluateJobMatch(resumeText, job) {
  const config = await getActiveConfig()
  if (!config) return { match_score: 60, suggestion: 'AI not configured', pass_recommendation: true }

  try {
    const prompt = `你是一位资深 HR，请根据以下简历和岗位信息评估匹配度。

简历：
${resumeText.slice(0, 3000)}

岗位：${job.title}
公司：${job.company}
要求：${job.requirements || '无特殊要求'}
描述：${job.description || '无描述'}

请评估简历与岗位的匹配程度，并给出是否建议通过。
请以 JSON 格式返回，字段为 match_score（0-100的整数，表示匹配分数）和 suggestion（一句话建议理由，不超过50字）和 pass_recommendation（boolean，是否建议通过）。

JSON格式：
{
  "match_score": 85,
  "suggestion": "简历与岗位要求高度匹配，建议通过",
  "pass_recommendation": true
}`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 256,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJobMatchResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 256,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJobMatchResponse(textContent)
    }
  } catch (err) {
    console.error('Evaluate job match error:', err)
    return { match_score: 60, suggestion: 'AI evaluation failed: ' + err.message, pass_recommendation: true }
  }
}

function parseJobMatchResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) {
      const parsed = JSON.parse(json[0])
      // 确保 match_score 是整数
      parsed.match_score = Math.max(0, Math.min(100, Math.round(parsed.match_score || 60)))
      return parsed
    }
  } catch {}
  return { match_score: 60, suggestion: 'Parse failed', pass_recommendation: true }
}

export async function generateInterviewComment(scores) {
  const config = await getActiveConfig()
  if (!config) return 'AI not configured'

  const { expression_score, knowledge_score, adaptability_score, professionalism_score } = scores
  const total = expression_score + knowledge_score + adaptability_score + professionalism_score
  // 计算加权后的面试分（满分70）
  const interviewScore = Math.round(total * 0.7)

  try {
    const prompt = `你是一位资深面试官。请根据以下面试打分，生成一段专业、简洁的面试评语。

面试得分：
- 表达能力（满分20）：${expression_score}分
- 专业知识（满分30）：${knowledge_score}分
- 应变能力（满分30）：${adaptability_score}分
- 职业素养（满分20）：${professionalism_score}分
- 面试原始分（满分100）：${total}分
- 面试成绩（加权后满分70）：${interviewScore}分

要求：
1. 字数控制在50-100字之间
2. 不要包含具体分数
3. 语言客观专业，突出优点和不足

请直接给出评语。`

    const maxTokens = config.maxTokens || 300

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text?.trim() || 'AI评语生成失败'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: config.temperature ?? 0.7
      })
      return response.choices?.[0]?.message?.content?.trim() || 'AI评语生成失败'
    }
  } catch (err) {
    console.error('Generate interview comment error:', err)
    return 'AI评语生成失败: ' + err.message
  }
}

function parseJSONResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) return JSON.parse(json[0])
  } catch {}
  return { score: 60, reason: 'Parse failed' }
}

// 解析简历评分响应（初次评分）
function parseResumeResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) {
      const parsed = JSON.parse(json[0])
      // 确保必要字段存在
      return {
        score: Math.max(0, Math.min(100, Math.round(parsed.score || 60))),
        dimensions: {
          basic: Math.max(0, Math.min(15, Math.round(parsed.dimensions?.basic || 10))),
          education: Math.max(0, Math.min(15, Math.round(parsed.dimensions?.education || 10))),
          experience: Math.max(0, Math.min(25, Math.round(parsed.dimensions?.experience || 15))),
          skills: Math.max(0, Math.min(20, Math.round(parsed.dimensions?.skills || 12))),
          projects: Math.max(0, Math.min(15, Math.round(parsed.dimensions?.projects || 10))),
          potential: Math.max(0, Math.min(10, Math.round(parsed.dimensions?.potential || 6)))
        },
        strengths: parsed.strengths || '',
        weaknesses: parsed.weaknesses || '',
        reason: parsed.reason || ''
      }
    }
  } catch (e) {
    console.error('Parse resume response error:', e)
  }
  return { score: 60, dimensions: {}, strengths: '', weaknesses: '', reason: 'Parse failed' }
}

// 解析简历二次评分响应
function parseReEvaluateResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) {
      const parsed = JSON.parse(json[0])
      return {
        score: Math.max(0, Math.min(100, Math.round(parsed.score || 60))),
        improved: parsed.improved || false,
        improvement: parsed.improvement || '',
        dimensions: {
          basic: Math.max(0, Math.min(15, Math.round(parsed.dimensions?.basic || 10))),
          education: Math.max(0, Math.min(15, Math.round(parsed.dimensions?.education || 10))),
          experience: Math.max(0, Math.min(25, Math.round(parsed.dimensions?.experience || 15))),
          skills: Math.max(0, Math.min(20, Math.round(parsed.dimensions?.skills || 12))),
          projects: Math.max(0, Math.min(15, Math.round(parsed.dimensions?.projects || 10))),
          potential: Math.max(0, Math.min(10, Math.round(parsed.dimensions?.potential || 6)))
        },
        newStrengths: parsed.newStrengths || '',
        remainingIssues: parsed.remainingIssues || '',
        newIssues: parsed.newIssues || '',
        reason: parsed.reason || ''
      }
    }
  } catch (e) {
    console.error('Parse re-evaluate response error:', e)
  }
  return { score: 60, improved: false, dimensions: {}, reason: 'Parse failed' }
}

export function maskApiKey(key) {
  if (!key || key.length < 13) return key
  return key.slice(0, 6) + '...' + key.slice(-6)
}

// 生成简历修改意见（简洁明了，告诉学生具体要改什么）
export async function generateResumeModification(text, score) {
  const config = await getActiveConfig()
  if (!config) return '请修改简历：完善实习经历描述，量化工作成果'

  try {
    const prompt = `你是一位HR专家，需要给学生的简历提出具体、可操作的修改意见。

简历：
${text.slice(0, 3000)}

## 要求：
1. 直接给出修改意见，不要评价
2. 意见要具体、可操作，比如"在实习经历中补充具体的工作内容和成果数据"
3. 最多3条最关键的修改建议
4. 用大白话，通俗易懂
5. 不要超过50字

直接输出修改意见，不要多余解释。`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 200,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text?.trim() || '请修改简历内容'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 200,
        temperature: config.temperature
      })
      return response.choices?.[0]?.message?.content?.trim() || '请修改简历内容'
    }
  } catch (err) {
    console.error('Generate modification error:', err)
    return '请修改简历：完善实习经历描述，量化工作成果'
  }
}

// 生成简单评价（30字以内，大白话）
export async function generateSimpleComment(text, score) {
  const config = await getActiveConfig()
  if (!config) return '简历整体还行，可进一步完善'

  try {
    const prompt = `你是一位HR专家，用简短的大白话评价这份简历。

简历：
${text.slice(0, 3000)}

## 要求：
1. 不超过30个字
2. 用最通俗易懂的大白话
3. 可以是正面评价，也可以指出小问题
4. 不要用专业术语

直接输出一句话评价，不要多余解释。`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 100,
        messages: [{ role: 'user', content: prompt }]
      })
      return response.content?.[0]?.text?.trim() || '简历整体还行，可进一步完善'
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 100,
        temperature: config.temperature
      })
      return response.choices?.[0]?.message?.content?.trim() || '简历整体还行，可进一步完善'
    }
  } catch (err) {
    console.error('Generate comment error:', err)
    return '简历整体还行，可进一步完善'
  }
}

export async function getActiveConfig() {
  const config = await db.prepare('SELECT * FROM ai_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1').get()
  if (!config) return null
  return {
    id: config.id,
    baseURL: config.base_url,
    apiKey: config.api_key,
    model: config.model,
    provider: config.provider,
    temperature: config.temperature,
    maxTokens: config.max_tokens
  }
}

export function createAIClient(config) {
  if (config.provider === 'anthropic') {
    return new Anthropic({ apiKey: config.apiKey })
  }
  // openai compatible - ensure baseURL ends with /v1
  let baseURL = config.baseURL
  if (!baseURL.endsWith('/v1')) {
    baseURL = baseURL.replace(/\/?$/, '/v1')
  }
  return new OpenAI({
    baseURL,
    apiKey: config.apiKey
  })
}

export async function testAIConnection(config) {
  const client = createAIClient(config)

  if (config.provider === 'anthropic') {
    const response = await client.messages.create({
      model: config.model,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'Hi' }]
    })
    return { success: true, model: config.model }
  } else {
    // openai compatible
    const response = await client.chat.completions.create({
      model: config.model,
      messages: [{ role: 'user', content: 'Hi' }],
      max_tokens: 10
    })
    return { success: true, model: response.model || config.model }
  }
}
