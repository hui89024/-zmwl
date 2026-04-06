import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { db } from '../db.js'

const apiKey = process.env.ANTHROPIC_API_KEY
const client = apiKey ? new Anthropic({ apiKey }) : null

export async function evaluateResume(text) {
  const config = await getActiveConfig()
  if (!config) return { score: 60, reason: 'AI not configured' }

  try {
    const prompt = `你是一位 HR 专家，请根据以下简历内容给出一个百分制评分（0-100），并简要说明理由。以 JSON 格式返回，字段为 score 和 reason。简历内容：\n\n${text.slice(0, 4000)}`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 512,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { score: 60, reason: 'AI evaluation failed' }
      return parseJSONResponse(textContent)
    } else {
      // openai compatible
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 512,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { score: 60, reason: 'AI evaluation failed' }
      return parseJSONResponse(textContent)
    }
  } catch (err) {
    return { score: 60, reason: 'AI evaluation failed: ' + err.message }
  }
}

export async function evaluateJobMatch(resumeText, job) {
  const config = await getActiveConfig()
  if (!config) return { match_score: 60, suggestion: 'AI not configured', pass_recommendation: true }

  try {
    const prompt = `你是一位招聘专员。请根据以下简历和岗位信息，评估匹配度并给出建议。以 JSON 格式返回，字段为 match_score、suggestion、pass_recommendation（布尔值）。\n\n简历：\n${resumeText.slice(0, 2000)}\n\n岗位：${job.title}\n公司：${job.company}\n要求：${job.requirements}\n职责：${job.description}`

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: config.maxTokens || 512,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJSONResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: config.maxTokens || 512,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJSONResponse(textContent)
    }
  } catch (err) {
    return { match_score: 60, suggestion: 'AI evaluation failed: ' + err.message, pass_recommendation: true }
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
  return { score: 60, reason: 'Parse failed', match_score: 60, suggestion: 'Parse failed', pass_recommendation: true }
}

export function maskApiKey(key) {
  if (!key || key.length < 13) return key
  return key.slice(0, 6) + '...' + key.slice(-6)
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

export async function analyzeJobMatch(resumeText, job) {
  const config = await getActiveConfig()
  if (!config) return { match_score: 60, match_label: '一般', match_reason: 'AI 未配置' }

  try {
    const prompt = `你是一位资深 HR，请根据以下简历和岗位信息评估匹配度。

简历内容：
${resumeText.slice(0, 3000)}

岗位信息：
- 名称：${job.title}
- 公司：${job.company}
- 要求：${job.requirements || '无'}
- 职责：${job.description || '无'}
- 经验要求：${job.experience_required || '无'}
- 学历要求：${job.education_required || '无'}

请以 JSON 格式返回，字段说明：
- match_score: 0-100的整数，表示匹配分数
- match_label: 根据分数选择"强烈推荐"(>=85)、"较适合"(70-84)、"一般"(50-69)、"不太适合"(<50)
- match_reason: 一句话简述匹配理由，不超过30字

示例输出：
{
  "match_score": 88,
  "match_label": "强烈推荐",
  "match_reason": "技术栈完全匹配，有3年相关经验"
}`

    const maxTokens = config.maxTokens || 512
    let result

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) throw new Error('Empty response')
      result = parseMatchResponse(textContent)
    } else {
      const client = createAIClient(config)
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxTokens,
        temperature: config.temperature
      })
      const textContent = response.choices?.[0]?.message?.content
      if (!textContent) throw new Error('Empty response')
      result = parseMatchResponse(textContent)
    }

    return result
  } catch (err) {
    console.error('Analyze job match error:', err)
    return { match_score: 60, match_label: '一般', match_reason: 'AI 分析失败' }
  }
}

function parseMatchResponse(text) {
  try {
    const json = text.match(/\{[\s\S]*\}/)
    if (json) {
      const data = JSON.parse(json[0])
      // 验证并规范化数据
      let score = parseInt(data.match_score) || 60
      score = Math.max(0, Math.min(100, score))

      let label = data.match_label
      if (!['强烈推荐', '较适合', '一般', '不太适合'].includes(label)) {
        // 根据分数重新计算标签
        if (score >= 85) label = '强烈推荐'
        else if (score >= 70) label = '较适合'
        else if (score >= 50) label = '一般'
        else label = '不太适合'
      }

      return {
        match_score: score,
        match_label: label,
        match_reason: (data.match_reason || '暂无匹配说明').slice(0, 50)
      }
    }
  } catch (e) {
    console.error('Parse match response error:', e)
  }
  return { match_score: 60, match_label: '一般', match_reason: '解析失败' }
}
