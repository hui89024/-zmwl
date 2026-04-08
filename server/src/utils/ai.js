import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { db } from '../db.js'
import { getPrompt } from './prompts.js'

const apiKey = process.env.ANTHROPIC_API_KEY
const client = apiKey ? new Anthropic({ apiKey }) : null

export async function evaluateResume(text) {
  const config = await getActiveConfig()
  if (!config) return { score: 60, reason: 'AI not configured', dimensions: {} }

  try {
    // 从数据库获取提示词
    const prompt = await getPrompt('resume_evaluate', {
      resumeText: text.slice(0, 4000)
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 1024

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { score: 60, reason: 'AI evaluation failed', dimensions: {} }
      return parseResumeResponse(textContent)
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        max_tokens: maxTokens,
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
    // 从数据库获取提示词
    const prompt = await getPrompt('resume_re_evaluate', {
      resumeText: text.slice(0, 4000),
      previousScore: previousScore || '60',
      previousReason: (previousReason || '无') + previousDimensionsStr
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 1024

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { score: 60, reason: 'AI evaluation failed', improved: false, dimensions: {} }
      return parseReEvaluateResponse(textContent)
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        max_tokens: maxTokens,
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
    // 从数据库获取提示词
    const prompt = await getPrompt('interview_reference', {
      resumeText: resumeText.slice(0, 2000),
      jobTitle: job.title,
      jobRequirements: job.requirements || ''
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 600

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      return response.content?.[0]?.text || 'AI evaluation failed'
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        max_tokens: maxTokens,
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
    // 从数据库获取提示词
    const prompt = await getPrompt('final_feedback', {
      resumeScore: resumeScore,
      interviewScore: Math.round((interview.expression_score + interview.knowledge_score + interview.adaptability_score + interview.professionalism_score) * 0.7),
      jobTitles: jobTitles.join('、')
    })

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
    // 从数据库获取提示词
    const prompt = await getPrompt('job_match', {
      resumeText: resumeText.slice(0, 3000),
      jobTitle: job.title,
      jobRequirements: job.requirements || '无特殊要求'
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 256

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      const textContent = response.content?.[0]?.text
      if (!textContent) return { match_score: 60, suggestion: 'AI evaluation failed', pass_recommendation: true }
      return parseJobMatchResponse(textContent)
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        max_tokens: maxTokens,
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
    // 从数据库获取提示词
    const prompt = await getPrompt('interview_comment', {
      expression_score,
      knowledge_score,
      adaptability_score,
      professionalism_score,
      totalScore: total,
      interviewScore: interviewScore
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 300

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      return response.content?.[0]?.text?.trim() || 'AI评语生成失败'
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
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
    // 从数据库获取提示词
    const prompt = await getPrompt('resume_modification', {
      resumeText: text.slice(0, 3000),
      score: score
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 200

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      return response.content?.[0]?.text?.trim() || '请修改简历内容'
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        max_tokens: maxTokens,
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
    // 从数据库获取提示词
    const prompt = await getPrompt('resume_simple_comment', {
      resumeText: text.slice(0, 3000),
      score: score
    })

    const maxTokens = prompt.modelParams.max_tokens || config.maxTokens || 100

    if (config.provider === 'anthropic') {
      const client = createAIClient(config)
      const response = await client.messages.create({
        model: config.model,
        max_tokens: maxTokens,
        system: prompt.systemPrompt,
        messages: [{ role: 'user', content: prompt.userPrompt }]
      })
      return response.content?.[0]?.text?.trim() || '简历整体还行，可进一步完善'
    } else {
      const client = createAIClient(config)
      const messages = []
      if (prompt.systemPrompt) {
        messages.push({ role: 'system', content: prompt.systemPrompt })
      }
      messages.push({ role: 'user', content: prompt.userPrompt })

      const response = await client.chat.completions.create({
        model: config.model,
        messages,
        max_tokens: maxTokens,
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
