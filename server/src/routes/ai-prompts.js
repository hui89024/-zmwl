import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { db } from '../db.js'
import { logOperation } from './logs.js'

const router = Router()

// 辅助函数：记录操作日志
async function recordLog(req, action, targetType, targetId, targetName, details = {}) {
  await logOperation({
    userId: req.user?.id,
    username: req.user?.username || 'unknown',
    role: req.user?.role || 'unknown',
    action,
    targetType,
    targetId,
    targetName,
    details,
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  })
}

// GET /api/admin/ai-prompts - 获取所有提示词列表
router.get('/ai-prompts', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const rows = await db.prepare(`
      SELECT * FROM ai_prompts
      ORDER BY prompt_key
    `).all()

    // 解析JSON字段
    const prompts = rows.map(row => ({
      ...row,
      variables: typeof row.variables === 'string' ? JSON.parse(row.variables) : row.variables,
      model_params: typeof row.model_params === 'string' ? JSON.parse(row.model_params) : row.model_params
    }))

    res.json(prompts)
  } catch (err) {
    next(err)
  }
})

// GET /api/admin/ai-prompts/:key - 获取单个提示词详情
router.get('/ai-prompts/:key', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const row = await db.prepare(`
      SELECT * FROM ai_prompts WHERE prompt_key = $1
    `).get(req.params.key)

    if (!row) {
      return res.status(404).json({ code: 404, message: '提示词不存在' })
    }

    // 解析JSON字段
    res.json({
      ...row,
      variables: typeof row.variables === 'string' ? JSON.parse(row.variables) : row.variables,
      model_params: typeof row.model_params === 'string' ? JSON.parse(row.model_params) : row.model_params
    })
  } catch (err) {
    next(err)
  }
})

// PUT /api/admin/ai-prompts/:key - 更新提示词配置
router.put('/ai-prompts/:key', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { system_prompt, user_prompt, variables, model_params, is_enabled } = req.body

    // 检查提示词是否存在
    const existing = await db.prepare('SELECT * FROM ai_prompts WHERE prompt_key = $1').get(req.params.key)
    if (!existing) {
      return res.status(404).json({ code: 404, message: '提示词不存在' })
    }

    // 检查是否可编辑
    if (!existing.is_editable) {
      return res.status(403).json({ code: 403, message: '该提示词不允许编辑' })
    }

    // 更新提示词
    await db.prepare(`
      UPDATE ai_prompts
      SET system_prompt = $1,
          user_prompt = $2,
          variables = $3,
          model_params = $4,
          is_enabled = $5,
          updated_at = NOW()
      WHERE prompt_key = $6
    `).run(
      system_prompt || '',
      user_prompt,
      JSON.stringify(variables || []),
      JSON.stringify(model_params || {}),
      is_enabled,
      req.params.key
    )

    // 记录日志
    await recordLog(req, '修改AI提示词', 'ai_prompt', existing.id, existing.prompt_name, {
      prompt_key: req.params.key,
      is_enabled
    })

    res.json({ message: '更新成功' })
  } catch (err) {
    next(err)
  }
})

// POST /api/admin/ai-prompts/:key/reset - 恢复默认提示词
router.post('/ai-prompts/:key/reset', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { key } = req.params

    // 获取默认提示词
    const defaultPrompts = getDefaultPrompts()
    const defaultPrompt = defaultPrompts[key]

    if (!defaultPrompt) {
      return res.status(404).json({ code: 404, message: '未找到默认提示词' })
    }

    // 更新为默认值
    await db.prepare(`
      UPDATE ai_prompts
      SET system_prompt = $1,
          user_prompt = $2,
          variables = $3,
          model_params = $4,
          is_enabled = TRUE,
          updated_at = NOW()
      WHERE prompt_key = $5
    `).run(
      defaultPrompt.system_prompt,
      defaultPrompt.user_prompt,
      JSON.stringify(defaultPrompt.variables),
      JSON.stringify(defaultPrompt.model_params),
      key
    )

    // 记录日志
    await recordLog(req, '重置AI提示词', 'ai_prompt', 0, key, { prompt_key: key })

    res.json({ message: '已恢复默认' })
  } catch (err) {
    next(err)
  }
})

// POST /api/admin/ai-prompts/:key/test - 测试提示词效果
router.post('/ai-prompts/:key/test', authenticate, requireRole('admin'), async (req, res, next) => {
  try {
    const { key } = req.params
    const { testData } = req.body

    // 获取提示词配置
    const prompt = await db.prepare('SELECT * FROM ai_prompts WHERE prompt_key = $1').get(key)
    if (!prompt) {
      return res.status(404).json({ code: 404, message: '提示词不存在' })
    }

    // 渲染提示词模板
    let userPrompt = prompt.user_prompt
    for (const [k, v] of Object.entries(testData || {})) {
      userPrompt = userPrompt.replace(new RegExp(`\\$\\{${k}\\}`, 'g'), v)
    }

    // 返回渲染后的提示词（不实际调用AI，避免费用）
    res.json({
      success: true,
      renderedPrompt: userPrompt,
      systemPrompt: prompt.system_prompt,
      variables: typeof prompt.variables === 'string' ? JSON.parse(prompt.variables) : prompt.variables,
      note: '这是渲染后的提示词内容，实际AI调用会使用此提示词'
    })
  } catch (err) {
    next(err)
  }
})

// 默认提示词定义
function getDefaultPrompts() {
  return {
    resume_evaluate: {
      system_prompt: '',
      user_prompt: '你是一位资深HR专家，负责评估学生求职简历。请根据以下简历内容，从多个维度进行专业评估。\n\n## 评估维度（总分100分）\n\n### 1. 基本信息与结构（15分）\n- 简历格式是否规范、清晰\n- 信息是否完整（姓名、联系方式、教育背景）\n- 整体结构是否合理\n\n### 2. 教育背景（15分）\n- 学校层次与专业相关性\n- GPA/排名/奖学金等亮点\n- 学术成就与岗位匹配度\n\n### 3. 实习/实践经验（25分）\n- 实习经历的质量和相关性\n- 工作内容的具体程度（是否量化成果）\n- 能力提升与岗位匹配度\n\n### 4. 技能与特长（20分）\n- 专业技能与岗位要求匹配度\n- 技能证书、语言能力等\n- 技能的广度和深度\n\n### 5. 项目/校园活动（15分）\n- 项目经历的含金量\n- 担任角色与贡献度\n- 成果与影响力\n\n### 6. 自我评价与潜力（10分）\n- 自我认知是否清晰\n- 职业规划是否明确\n- 发展潜力评估\n\n---\n\n## 简历内容：\n${resumeText}\n\n## 输出要求：\n请返回JSON格式：\n{\n  "score": 85,\n  "dimensions": {\n    "basic": 12,\n    "education": 13,\n    "experience": 22,\n    "skills": 16,\n    "projects": 12,\n    "potential": 10\n  },\n  "strengths": "优点1；优点2；优点3",\n  "weaknesses": "不足1；不足2；不足3",\n  "reason": "综合评价理由"\n}',
      variables: ['resumeText'],
      model_params: { max_tokens: 1024 }
    },
    resume_re_evaluate: {
      system_prompt: '',
      user_prompt: '你是一位资深HR专家，负责评估学生修改后的求职简历，并与之前的评分进行对比分析。\n\n## 上次评分概况\n- 上次总分：${previousScore}分\n- 上次评价：${previousReason}\n\n## 本次评估维度（总分100分）：\n\n### 1. 基本信息与结构（15分）\n- 简历格式是否规范、清晰\n- 信息是否完整\n- 整体结构是否合理\n\n### 2. 教育背景（15分）\n- 学校层次与专业相关性\n\n### 3. 实习/实践经验（25分）\n- 实习经历的质量和相关性\n\n### 4. 技能与特长（20分）\n- 专业技能匹配度\n\n### 5. 项目/校园活动（15分）\n- 项目经历的含金量\n\n### 6. 自我评价与潜力（10分）\n- 自我认知是否清晰\n\n---\n\n## 本次简历内容：\n${resumeText}\n\n## 评分原则：\n1. 本次评分应基于本次简历的实际内容\n2. 如果简历内容确实有改进时，才应提高对应维度的分数\n3. 重点关注哪些方面确实改进了\n\n## 输出要求：\n请返回JSON格式：\n{\n  "score": 85,\n  "improved": true,\n  "improvement": "具体改进了什么",\n  "dimensions": {\n    "basic": 12,\n    "education": 13,\n    "experience": 22,\n    "skills": 16,\n    "projects": 12,\n    "potential": 10\n  },\n  "newStrengths": "本次新增的亮点",\n  "remainingIssues": "仍未改进的问题",\n  "newIssues": "本次新出现的问题",\n  "reason": "本次评分综合理由"\n}',
      variables: ['resumeText', 'previousScore', 'previousReason'],
      model_params: { max_tokens: 1024 }
    },
    resume_modification: {
      system_prompt: '',
      user_prompt: '你是一位HR专家，需要给学生的简历提出具体、可操作的修改意见。\n\n简历：\n${resumeText}\n\n## 要求：\n1. 直接给出修改意见，不要评价\n2. 意见要具体、可操作\n3. 最多3条最关键的修改建议\n4. 用大白话，通俗易懂\n5. 不要超过50字\n\n直接输出修改意见，不要多余解释。',
      variables: ['resumeText'],
      model_params: { max_tokens: 200 }
    },
    resume_simple_comment: {
      system_prompt: '',
      user_prompt: '你是一位HR专家，用简短的大白话评价这份简历。\n\n简历：\n${resumeText}\n\n## 要求：\n1. 不超过30个字\n2. 用最通俗易懂的大白话\n3. 可以是正面评价，也可以指出小问题\n4. 不要用专业术语\n\n直接输出一句话评价。',
      variables: ['resumeText'],
      model_params: { max_tokens: 100 }
    },
    job_match: {
      system_prompt: '',
      user_prompt: '你是一位资深 HR，请根据以下简历和岗位信息评估匹配度。\n\n简历：\n${resumeText}\n\n岗位：${jobTitle}\n要求：${jobRequirements}\n\n请评估简历与岗位的匹配程度，并给出是否建议通过。\n请以 JSON 格式返回：\n{\n  "match_score": 85,\n  "suggestion": "简历与岗位要求高度匹配，建议通过",\n  "pass_recommendation": true\n}',
      variables: ['resumeText', 'jobTitle', 'jobRequirements'],
      model_params: { max_tokens: 256 }
    },
    interview_reference: {
      system_prompt: '',
      user_prompt: '你是一位面试官。请根据以下简历和岗位信息，生成面试参考：\n\n简历：\n${resumeText}\n\n岗位：${jobTitle}\n要求：${jobRequirements}\n\n请提供：\n1）推荐提问方向\n2）评价参考要点',
      variables: ['resumeText', 'jobTitle', 'jobRequirements'],
      model_params: { max_tokens: 600 }
    },
    interview_comment: {
      system_prompt: '',
      user_prompt: '你是一位资深面试官。请根据以下面试打分，生成一段专业、简洁的面试评语。\n\n面试得分：\n- 表达能力（满分20）：${expressionScore}分\n- 专业知识（满分30）：${knowledgeScore}分\n- 应变能力（满分30）：${adaptabilityScore}分\n- 职业素养（满分20）：${professionalismScore}分\n\n要求：\n1. 字数控制在50-100字之间\n2. 不要包含具体分数\n3. 语言客观专业，突出优点和不足\n\n请直接给出评语。',
      variables: ['expressionScore', 'knowledgeScore', 'adaptabilityScore', 'professionalismScore'],
      model_params: { max_tokens: 300 }
    },
    final_feedback: {
      system_prompt: '',
      user_prompt: '你是一位职业导师。请根据学生的整体表现生成综合评价。\n\n- 简历得分：${resumeScore}分\n- 面试得分：${interviewScore}分\n- 投递岗位：${jobTitles}\n\n请生成一段综合评价和改进建议，帮助学生了解自己的优势和不足。',
      variables: ['resumeScore', 'interviewScore', 'jobTitles'],
      model_params: { max_tokens: 600 }
    }
  }
}

export default router
