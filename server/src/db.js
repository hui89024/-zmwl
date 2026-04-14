import pg from 'pg'
const { Pool } = pg

// PostgreSQL 连接配置
const pool = new Pool({
  host: 'ybyp-postgresql.ns-29eqwqxf.svc',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'c7vzrp59',
})

// 导出 db 对象，兼容 SQLite 的 API
export const db = {
  prepare(sql) {
    // 转换 SQLite 语法到 PostgreSQL
    const pgSql = convertSql(sql)

    return {
      get(...params) {
        return pool.query(pgSql, params).then(res => res.rows[0] || null)
      },
      all(...params) {
        return pool.query(pgSql, params).then(res => res.rows)
      },
      run(...params) {
        return pool.query(pgSql, params).then(res => ({
          lastInsertRowid: res.rows[0]?.id || 0,
          changes: res.rowCount
        }))
      }
    }
  },
  async exec(sql) {
    const pgSql = convertSql(sql)
    await pool.query(pgSql)
  },
  async transaction(fn) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const result = await fn({
        prepare: (sql) => ({
          get: (...params) => client.query(convertSql(sql), params).then(r => r.rows[0] || null),
          all: (...params) => client.query(convertSql(sql), params).then(r => r.rows),
          run: (...params) => client.query(convertSql(sql), params).then(r => ({
            lastInsertRowid: r.rows[0]?.id || 0,
            changes: r.rowCount
          }))
        })
      })
      await client.query('COMMIT')
      return result
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  }
}

// SQL 转换函数
function convertSql(sql) {
  return sql
    // SQLite AUTOINCREMENT -> PostgreSQL SERIAL (在 CREATE TABLE 中处理)
    .replace(/INTEGER PRIMARY KEY AUTOINCREMENT/gi, 'SERIAL PRIMARY KEY')
    // SQLite DATETIME -> PostgreSQL TIMESTAMP
    .replace(/DATETIME/gi, 'TIMESTAMP')
    // SQLite CURRENT_TIMESTAMP -> PostgreSQL NOW()
    .replace(/CURRENT_TIMESTAMP/gi, 'NOW()')
    // SQLite 的 ? 占位符保持不变 (pg 支持)
    // SQLite INSERT OR IGNORE -> PostgreSQL INSERT ON CONFLICT DO NOTHING
    .replace(/INSERT OR IGNORE/gi, 'INSERT')
    // SQLite 的 LIMIT 1 在 UPDATE/DELETE 中需要特殊处理，这里简化
}

// 初始化数据库表
async function initDatabase() {
  const client = await pool.connect()
  try {
    // 创建表（如果不存在）
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('student','teacher','admin','interviewer')),
        real_name TEXT,
        password_changed INTEGER DEFAULT 0,
        initial_password TEXT,
        major TEXT,
        skills TEXT,
        phone TEXT,
        email TEXT,
        school TEXT,
        profile_completed INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS resumes (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id),
        file_path TEXT NOT NULL,
        object_name TEXT,
        file_name TEXT NOT NULL,
        parsed_text TEXT,
        auto_score REAL,
        adjusted_score REAL,
        ai_suggestion TEXT,
        teacher_comment TEXT,
        status TEXT DEFAULT 'active' CHECK(status IN ('active','deleted')),
        modification_type TEXT DEFAULT 'active' CHECK(modification_type IN ('active','student_modified','suggestion_modified')),
        previous_suggestion TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS jobs (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        company TEXT NOT NULL,
        category TEXT,
        description TEXT,
        requirements TEXT,
        location TEXT,
        salary_range TEXT,
        headcount INTEGER DEFAULT 1,
        experience_required TEXT,
        education_required TEXT,
        admin_id INTEGER NOT NULL REFERENCES users(id),
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS applications (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id),
        job_id INTEGER NOT NULL REFERENCES jobs(id),
        resume_id INTEGER NOT NULL REFERENCES resumes(id),
        reviewer_id INTEGER REFERENCES users(id),
        final_status TEXT DEFAULT '待审核' CHECK(final_status IN ('待审核','建议通过','建议不通过','已通过','未通过','已撤回')),
        ai_match_score INTEGER,
        ai_suggestion TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS interviews (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id),
        teacher_id INTEGER NOT NULL REFERENCES users(id),
        job_id INTEGER REFERENCES jobs(id),
        expression_score REAL NOT NULL,
        knowledge_score REAL NOT NULL,
        adaptability_score REAL NOT NULL,
        professionalism_score REAL NOT NULL,
        total_score REAL NOT NULL,
        ai_reference TEXT,
        comment TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS final_scores (
        id SERIAL PRIMARY KEY,
        student_id INTEGER UNIQUE NOT NULL REFERENCES users(id),
        resume_score REAL,
        interview_avg_score REAL,
        final_score REAL,
        ai_feedback TEXT,
        generated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS ai_configs (
        id SERIAL PRIMARY KEY,
        base_url TEXT NOT NULL DEFAULT 'https://api.openai.com/v1',
        api_key TEXT NOT NULL,
        model TEXT NOT NULL DEFAULT 'gpt-3.5-turbo',
        provider TEXT NOT NULL DEFAULT 'openai' CHECK(provider IN ('openai', 'anthropic')),
        temperature REAL DEFAULT 0.7,
        max_tokens INTEGER DEFAULT 2000,
        is_active INTEGER DEFAULT 1,
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS system_configs (
        id SERIAL PRIMARY KEY,
        config_key TEXT UNIQUE NOT NULL,
        config_value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS operation_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        username TEXT NOT NULL,
        role TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT,
        target_id INTEGER,
        target_name TEXT,
        details JSONB,
        ip_address TEXT,
        user_agent TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_operation_logs_user_id ON operation_logs(user_id);
      CREATE INDEX IF NOT EXISTS idx_operation_logs_action ON operation_logs(action);
      CREATE INDEX IF NOT EXISTS idx_operation_logs_created_at ON operation_logs(created_at);

      CREATE TABLE IF NOT EXISTS interview_locations (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `)

    // 插入默认欢迎语配置
    await client.query(`
      INSERT INTO system_configs (config_key, config_value)
      VALUES ('welcome_message', '欢迎来到职面未来——就业模拟系统，2024级信息安全技术应用2班2026年春季学期一班一品专用系统。')
      ON CONFLICT (config_key) DO NOTHING
    `)

    // 插入签到二维码启用状态配置（默认禁用）
    await client.query(`
      INSERT INTO system_configs (config_key, config_value)
      VALUES ('signin_qr_enabled', 'false')
      ON CONFLICT (config_key) DO NOTHING
    `)

    console.log('Database initialized successfully')
  } finally {
    client.release()
  }
}

// 数据库迁移函数 - 确保新增字段存在
async function runMigrations() {
  const client = await pool.connect()
  try {
    // 检查 users 表的 role CHECK 约束是否包含 interviewer
    try {
      await client.query(`
        ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check
      `)
      await client.query(`
        ALTER TABLE users ADD CONSTRAINT users_role_check CHECK(role IN ('student','teacher','admin','interviewer'))
      `)
      console.log('Migration: updated users role CHECK constraint to include interviewer')
    } catch (e) {
      // 如果约束名称不同，忽略错误
      if (!e.message.includes('does not exist')) {
        console.log('Migration: users role constraint already updated or different name')
      }
    }

    // 检查 applications 表是否有 ai_match_score 字段
    const checkColumns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'applications' AND column_name IN ('ai_match_score', 'ai_suggestion', 'interview_teacher_id', 'interview_time', 'interview_location', 'signed_in', 'signed_in_at', 'interview_enabled')
    `)
    const existingColumns = checkColumns.rows.map(r => r.column_name)

    if (!existingColumns.includes('ai_match_score')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN ai_match_score INTEGER
      `)
      console.log('Migration: added ai_match_score to applications')
    }

    if (!existingColumns.includes('ai_suggestion')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN ai_suggestion TEXT
      `)
      console.log('Migration: added ai_suggestion to applications')
    }

    if (!existingColumns.includes('interview_teacher_id')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN interview_teacher_id INTEGER REFERENCES users(id)
      `)
      console.log('Migration: added interview_teacher_id to applications')
    }

    if (!existingColumns.includes('interview_time')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN interview_time TIMESTAMP
      `)
      console.log('Migration: added interview_time to applications')
    }

    if (!existingColumns.includes('interview_location')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN interview_location TEXT
      `)
      console.log('Migration: added interview_location to applications')
    }

    if (!existingColumns.includes('signed_in')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN signed_in INTEGER DEFAULT 0
      `)
      console.log('Migration: added signed_in to applications')
    }

    if (!existingColumns.includes('signed_in_at')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN signed_in_at TIMESTAMP
      `)
      console.log('Migration: added signed_in_at to applications')
    }

    if (!existingColumns.includes('interview_enabled')) {
      await client.query(`
        ALTER TABLE applications ADD COLUMN interview_enabled INTEGER DEFAULT 0
      `)
      console.log('Migration: added interview_enabled to applications')
    }

    // 检查 resumes 表是否有 modification_type 和 previous_suggestion 字段
    const checkResumesColumns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'resumes' AND column_name IN ('modification_type', 'previous_suggestion')
    `)
    const existingResumesColumns = checkResumesColumns.rows.map(r => r.column_name)

    if (!existingResumesColumns.includes('modification_type')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN modification_type TEXT DEFAULT 'active' CHECK(modification_type IN ('active','student_modified','suggestion_modified'))
      `)
      console.log('Migration: added modification_type to resumes')
    }

    if (!existingResumesColumns.includes('previous_suggestion')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN previous_suggestion TEXT
      `)
      console.log('Migration: added previous_suggestion to resumes')
    }

    // 检查 resumes 表是否有维度评分字段
    const checkDimensionColumns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'resumes' AND column_name IN ('ai_dimensions', 'previous_score', 'improvement', 'new_strengths', 'remaining_issues', 'new_issues')
    `)
    const existingDimensionColumns = checkDimensionColumns.rows.map(r => r.column_name)

    if (!existingDimensionColumns.includes('ai_dimensions')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN ai_dimensions JSONB
      `)
      console.log('Migration: added ai_dimensions to resumes')
    }

    if (!existingDimensionColumns.includes('previous_score')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN previous_score INTEGER
      `)
      console.log('Migration: added previous_score to resumes')
    }

    if (!existingDimensionColumns.includes('improvement')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN improvement TEXT
      `)
      console.log('Migration: added improvement to resumes')
    }

    if (!existingDimensionColumns.includes('new_strengths')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN new_strengths TEXT
      `)
      console.log('Migration: added new_strengths to resumes')
    }

    if (!existingDimensionColumns.includes('remaining_issues')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN remaining_issues TEXT
      `)
      console.log('Migration: added remaining_issues to resumes')
    }

    if (!existingDimensionColumns.includes('new_issues')) {
      await client.query(`
        ALTER TABLE resumes ADD COLUMN new_issues TEXT
      `)
      console.log('Migration: added new_issues to resumes')
    }

    // 检查 interview_locations 表是否存在
    const checkTable = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_name = 'interview_locations'
    `)
    if (checkTable.rows.length === 0) {
      await client.query(`
        CREATE TABLE interview_locations (
          id SERIAL PRIMARY KEY,
          name TEXT UNIQUE NOT NULL,
          created_at TIMESTAMP DEFAULT NOW()
        )
      `)
      // 添加默认地点
      await client.query(`
        INSERT INTO interview_locations (name) VALUES
          ('教学楼301'),
          ('教学楼302'),
          ('行政楼201'),
          ('图书馆报告厅'),
          ('线上面试')
        ON CONFLICT (name) DO NOTHING
      `)
      console.log('Migration: created interview_locations table with default locations')
    }

    // 检查 interview_locations 表是否有 created_by 字段
    const checkLocationColumns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'interview_locations' AND column_name = 'created_by'
    `)
    if (checkLocationColumns.rows.length === 0) {
      await client.query(`
        ALTER TABLE interview_locations ADD COLUMN created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
      `)
      console.log('Migration: added created_by to interview_locations')
    }

    // 检查 sign_in_codes 表是否存在
    const checkSignInTable = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_name = 'sign_in_codes'
    `)
    if (checkSignInTable.rows.length === 0) {
      await client.query(`
        CREATE TABLE sign_in_codes (
          id SERIAL PRIMARY KEY,
          code VARCHAR(8) UNIQUE NOT NULL,
          date DATE NOT NULL,
          qr_url TEXT,
          created_by INTEGER REFERENCES users(id),
          status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'used', 'expired')),
          created_at TIMESTAMP DEFAULT NOW()
        )
      `)
      console.log('Migration: created sign_in_codes table')
    }

    // 检查 interviews 表是否有 signed_in 相关字段
    const checkSignedInColumns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'interviews' AND column_name IN ('signed_in', 'signed_in_at')
    `)
    const existingSignedInColumns = checkSignedInColumns.rows.map(r => r.column_name)

    if (!existingSignedInColumns.includes('signed_in')) {
      await client.query(`
        ALTER TABLE interviews ADD COLUMN signed_in INTEGER DEFAULT 0
      `)
      console.log('Migration: added signed_in to interviews')
    }

    if (!existingSignedInColumns.includes('signed_in_at')) {
      await client.query(`
        ALTER TABLE interviews ADD COLUMN signed_in_at TIMESTAMP
      `)
      console.log('Migration: added signed_in_at to interviews')
    }

    // 检查 ai_prompts 表是否存在
    const checkAiPromptsTable = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_name = 'ai_prompts'
    `)
    if (checkAiPromptsTable.rows.length === 0) {
      await client.query(`
        CREATE TABLE ai_prompts (
          id SERIAL PRIMARY KEY,
          prompt_key VARCHAR(50) UNIQUE NOT NULL,
          prompt_name VARCHAR(100) NOT NULL,
          description TEXT,
          system_prompt TEXT,
          user_prompt TEXT NOT NULL,
          variables JSONB DEFAULT '[]',
          model_params JSONB DEFAULT '{}',
          is_enabled BOOLEAN DEFAULT TRUE,
          is_editable BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `)

      // 插入默认提示词
      await client.query(`
        INSERT INTO ai_prompts (prompt_key, prompt_name, description, system_prompt, user_prompt, variables, model_params) VALUES
        ('resume_evaluate', '简历初评', '首次上传简历时的AI评分，从多个维度进行专业评估', '', '你是一位资深HR专家，负责评估学生求职简历。请根据以下简历内容，从多个维度进行专业评估。\n\n## 评估维度（总分100分）\n\n### 1. 基本信息与结构（15分）\n- 简历格式是否规范、清晰\n- 信息是否完整（姓名、联系方式、教育背景）\n- 整体结构是否合理\n\n### 2. 教育背景（15分）\n- 学校层次与专业相关性\n- GPA/排名/奖学金等亮点\n- 学术成就与岗位匹配度\n\n### 3. 实习/实践经验（25分）\n- 实习经历的质量和相关性\n- 工作内容的具体程度（是否量化成果）\n- 能力提升与岗位匹配度\n\n### 4. 技能与特长（20分）\n- 专业技能与岗位要求匹配度\n- 技能证书、语言能力等\n- 技能的广度和深度\n\n### 5. 项目/校园活动（15分）\n- 项目经历的含金量\n- 担任角色与贡献度\n- 成果与影响力\n\n### 6. 自我评价与潜力（10分）\n- 自我认知是否清晰\n- 职业规划是否明确\n- 发展潜力评估\n\n---\n\n## 简历内容：\n${resumeText}\n\n## 输出要求：\n请返回JSON格式：\n{\n  "score": 85,\n  "dimensions": {\n    "basic": 12,\n    "education": 13,\n    "experience": 22,\n    "skills": 16,\n    "projects": 12,\n    "potential": 10\n  },\n  "strengths": "优点1；优点2；优点3",\n  "weaknesses": "不足1；不足2；不足3",\n  "reason": "综合评价理由"\n}', '["resumeText"]', '{"max_tokens": 1024}'),
        ('resume_re_evaluate', '简历复评', '修改后重新评分，与之前的评分进行对比分析', '', '你是一位资深HR专家，负责评估学生修改后的求职简历，并与之前的评分进行对比分析。\n\n## 上次评分概况\n- 上次总分：${previousScore}分\n- 上次评价：${previousReason}\n\n## 本次评估维度（总分100分）：\n\n### 1. 基本信息与结构（15分）\n- 简历格式是否规范、清晰\n- 信息是否完整\n- 整体结构是否合理\n\n### 2. 教育背景（15分）\n- 学校层次与专业相关性\n- GPA/排名/奖学金等亮点\n\n### 3. 实习/实践经验（25分）\n- 实习经历的质量和相关性\n- 工作内容的具体程度\n\n### 4. 技能与特长（20分）\n- 专业技能匹配度\n- 技能证书、语言能力\n\n### 5. 项目/校园活动（15分）\n- 项目经历的含金量\n- 担任角色与贡献度\n\n### 6. 自我评价与潜力（10分）\n- 自我认知是否清晰\n- 职业规划是否明确\n\n---\n\n## 本次简历内容：\n${resumeText}\n\n## 评分原则：\n1. 本次评分应基于本次简历的实际内容\n2. 如果简历内容确实有改进时，才应提高对应维度的分数\n3. 重点关注哪些方面确实改进了\n\n## 输出要求：\n请返回JSON格式：\n{\n  "score": 85,\n  "improved": true,\n  "improvement": "具体改进了什么",\n  "dimensions": {\n    "basic": 12,\n    "education": 13,\n    "experience": 22,\n    "skills": 16,\n    "projects": 12,\n    "potential": 10\n  },\n  "newStrengths": "本次新增的亮点",\n  "remainingIssues": "仍未改进的问题",\n  "newIssues": "本次新出现的问题",\n  "reason": "本次评分综合理由"\n}', '["resumeText", "previousScore", "previousReason"]', '{"max_tokens": 1024}'),
        ('resume_modification', '生成修改意见', '告诉学生具体要如何修改简历', '', '你是一位HR专家，需要给学生的简历提出具体、可操作的修改意见。\n\n简历：\n${resumeText}\n\n## 要求：\n1. 直接给出修改意见，不要评价\n2. 意见要具体、可操作\n3. 最多3条最关键的修改建议\n4. 用大白话，通俗易懂\n5. 不要超过50字\n\n直接输出修改意见，不要多余解释。', '["resumeText"]', '{"max_tokens": 200}'),
        ('resume_simple_comment', '生成简单评价', '简短的大白话评价', '', '你是一位HR专家，用简短的大白话评价这份简历。\n\n简历：\n${resumeText}\n\n## 要求：\n1. 不超过30个字\n2. 用最通俗易懂的大白话\n3. 可以是正面评价，也可以指出小问题\n4. 不要用专业术语\n\n直接输出一句话评价。', '["resumeText"]', '{"max_tokens": 100}'),
        ('job_match', '岗位匹配评估', '评估简历与岗位的匹配程度', '', '你是一位资深 HR，请根据以下简历和岗位信息评估匹配度。\n\n简历：\n${resumeText}\n\n岗位：${jobTitle}\n要求：${jobRequirements}\n\n请评估简历与岗位的匹配程度，并给出是否建议通过。\n请以 JSON 格式返回：\n{\n  "match_score": 85,\n  "suggestion": "简历与岗位要求高度匹配，建议通过",\n  "pass_recommendation": true\n}', '["resumeText", "jobTitle", "jobRequirements"]', '{"max_tokens": 256}'),
        ('interview_reference', '面试参考生成', '为面试官生成面试问题和参考要点', '', '你是一位面试官。请根据以下简历和岗位信息，生成面试参考：\n\n简历：\n${resumeText}\n\n岗位：${jobTitle}\n要求：${jobRequirements}\n\n请提供：\n1）推荐提问方向\n2）评价参考要点', '["resumeText", "jobTitle", "jobRequirements"]', '{"max_tokens": 600}'),
        ('interview_comment', '面试评语生成', '基于面试评分生成专业评语', '', '你是一位资深面试官。请根据以下面试打分，生成一段专业、简洁的面试评语。\n\n面试得分：\n- 表达能力（满分20）：${expressionScore}分\n- 专业知识（满分30）：${knowledgeScore}分\n- 应变能力（满分30）：${adaptabilityScore}分\n- 职业素养（满分20）：${professionalismScore}分\n\n要求：\n1. 字数控制在50-100字之间\n2. 不要包含具体分数\n3. 语言客观专业，突出优点和不足\n\n请直接给出评语。', '["expressionScore", "knowledgeScore", "adaptabilityScore", "professionalismScore"]', '{"max_tokens": 300}'),
        ('final_feedback', '最终反馈生成', '生成学生的综合评价和改进建议', '', '你是一位职业导师。请根据学生的整体表现生成综合评价。\n\n- 简历得分：${resumeScore}分\n- 面试得分：${interviewScore}分\n- 投递岗位：${jobTitles}\n\n请生成一段综合评价和改进建议，帮助学生了解自己的优势和不足。', '["resumeScore", "interviewScore", "jobTitles"]', '{"max_tokens": 600}')
      `)

      console.log('Migration: created ai_prompts table with default prompts')
    }

    // 检查 page_permissions 表是否存在
    const checkPagePermissionsTable = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_name = 'page_permissions'
    `)
    if (checkPagePermissionsTable.rows.length === 0) {
      await client.query(`
        CREATE TABLE page_permissions (
          id SERIAL PRIMARY KEY,
          page_key VARCHAR(50) UNIQUE NOT NULL,
          page_name VARCHAR(100) NOT NULL,
          description TEXT,
          is_enabled BOOLEAN DEFAULT TRUE,
          start_time TIMESTAMP,
          end_time TIMESTAMP,
          allow_roles JSONB DEFAULT '["student"]',
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        )
      `)

      // 插入默认页面权限配置
      await client.query(`
        INSERT INTO page_permissions (page_key, page_name, description, is_enabled, start_time, end_time, allow_roles) VALUES
        ('resume', '简历管理', '学生上传、查看和修改简历', TRUE, NULL, NULL, '["student"]'),
        ('jobs', '岗位浏览', '浏览和投递招聘岗位', TRUE, NULL, NULL, '["student"]'),
        ('applications', '我的投递', '查看已投递的岗位记录', TRUE, NULL, NULL, '["student"]'),
        ('interview', '面试安排', '查看面试安排和面试信息', TRUE, NULL, NULL, '["student"]'),
        ('signin', '签到功能', '面试签到功能', TRUE, NULL, NULL, '["student"]'),
        ('score', '成绩查询', '查询简历评分和面试评分', TRUE, NULL, NULL, '["student"]')
      `)

      console.log('Migration: created page_permissions table with default permissions')
    }
  } catch (err) {
    console.error('Migration error:', err.message)
  } finally {
    client.release()
  }
}

// 清除数据（保留AI配置和管理员账号）
async function clearData() {
  const client = await pool.connect()
  try {
    // 清除所有表数据，但保留 ai_configs 和 admin 用户
    await client.query('BEGIN')

    // 清除面试数据
    await client.query('DELETE FROM interviews')

    // 清除最终成绩
    await client.query('DELETE FROM final_scores')

    // 清除申请数据
    await client.query('DELETE FROM applications')

    // 清除简历数据
    await client.query('DELETE FROM resumes')

    // 清除岗位数据
    await client.query('DELETE FROM jobs')

    // 清除非管理员用户
    await client.query("DELETE FROM users WHERE role != 'admin'")

    // 重置序列
    await client.query("SELECT setval('interviews_id_seq', 1, false)")
    await client.query("SELECT setval('final_scores_id_seq', 1, false)")
    await client.query("SELECT setval('applications_id_seq', 1, false)")
    await client.query("SELECT setval('resumes_id_seq', 1, false)")
    await client.query("SELECT setval('jobs_id_seq', 1, false)")

    await client.query('COMMIT')
    console.log('Data cleared successfully (AI configs and admin users preserved)')
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}

// 执行初始化
await initDatabase()

// 执行数据库迁移
await runMigrations()

// 导出清理函数供需要时使用（仅在需要时手动调用）
export { clearData, pool }
