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
      WHERE table_name = 'applications' AND column_name IN ('ai_match_score', 'ai_suggestion', 'interview_teacher_id', 'interview_time', 'interview_location', 'signed_in', 'signed_in_at')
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
