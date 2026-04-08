import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'
import './db.js'
import { errorHandler } from './middleware/error.js'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'
import resumesRouter from './routes/resumes.js'
import jobsRouter from './routes/jobs.js'
import applicationsRouter from './routes/applications.js'
import interviewsRouter from './routes/interviews.js'
import scoresRouter from './routes/scores.js'
import aiConfigRouter from './routes/ai-config.js'
import aiPromptsRouter from './routes/ai-prompts.js'
import systemRouter from './routes/system.js'
import logsRouter from './routes/logs.js'
import signinRouter from './routes/signin.js'
import pagePermissionsRouter from './routes/page-permissions.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = process.env.PORT || 3001

export function createApp() {
  const application = express()
  application.use(cors())
  application.use(express.json())
  // 本地存储已禁用，仅使用对象存储
  application.get('/api/health', (req, res) => res.json({ ok: true }))
  application.use('/api/auth', authRouter)
  application.use('/api/users', usersRouter)
  application.use('/api/resumes', resumesRouter)
  application.use('/api/jobs', jobsRouter)
  application.use('/api/applications', applicationsRouter)
  application.use('/api/interviews', interviewsRouter)
  application.use('/api/scores', scoresRouter)
  application.use('/api/admin', aiConfigRouter)
  application.use('/api/admin', aiPromptsRouter)
  application.use('/api/system', systemRouter)
  application.use('/api/logs', logsRouter)
  application.use('/api/signin', signinRouter)
  application.use('/api', pagePermissionsRouter)
  application.use(errorHandler)
  return application
}

if (process.env.NODE_ENV !== 'test') {
  const app = createApp()
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}
