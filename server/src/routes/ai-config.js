import { Router } from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import { db } from '../db.js'
import { maskApiKey, testAIConnection } from '../utils/ai.js'

const router = Router()

// GET /api/admin/ai-config - 获取当前配置
router.get('/ai-config', authenticate, requireRole('admin'), async (req, res) => {
  const row = await db.prepare('SELECT * FROM ai_configs WHERE is_active = 1 ORDER BY id DESC LIMIT 1').get()

  if (!row) {
    return res.status(404).json({ code: 404, message: 'AI config not found' })
  }

  res.json({
    id: row.id,
    baseURL: row.base_url,
    apiKey: maskApiKey(row.api_key),
    model: row.model,
    provider: row.provider,
    temperature: row.temperature,
    maxTokens: row.max_tokens
  })
})

// POST /api/admin/ai-config - 保存配置
router.post('/ai-config', authenticate, requireRole('admin'), async (req, res) => {
  const { baseURL, apiKey, model, provider, temperature, maxTokens } = req.body

  // 验证必填字段
  if (!baseURL || !apiKey || !model || !provider) {
    return res.status(400).json({ code: 400, message: 'Missing required fields' })
  }

  // 验证 provider
  if (!['openai', 'anthropic'].includes(provider)) {
    return res.status(400).json({ code: 400, message: 'Invalid provider' })
  }

  // 先禁用所有配置
  await db.prepare('UPDATE ai_configs SET is_active = 0').run()

  // 插入新配置
  const result = await db.prepare(`
    INSERT INTO ai_configs (base_url, api_key, model, provider, temperature, max_tokens, is_active)
    VALUES ($1, $2, $3, $4, $5, $6, 1) RETURNING id
  `).run(baseURL, apiKey, model, provider, temperature ?? 0.7, maxTokens ?? 2000)

  res.status(201).json({
    id: result.lastInsertRowid,
    baseURL,
    apiKey: maskApiKey(apiKey),
    model,
    provider,
    temperature: temperature ?? 0.7,
    maxTokens: maxTokens ?? 2000
  })
})

// POST /api/admin/ai-config/test - 测试连接
router.post('/ai-config/test', authenticate, requireRole('admin'), async (req, res) => {
  const { baseURL, apiKey, model, provider, temperature, maxTokens } = req.body

  // 验证必填字段
  if (!baseURL || !apiKey || !model || !provider) {
    return res.status(400).json({ code: 400, message: 'Missing required fields' })
  }

  try {
    const result = await testAIConnection({
      baseURL,
      apiKey,
      model,
      provider,
      temperature,
      maxTokens
    })

    res.json({
      success: true,
      model: result.model,
      message: '连接成功'
    })
  } catch (err) {
    res.json({
      success: false,
      message: '连接失败: ' + err.message
    })
  }
})

export default router
