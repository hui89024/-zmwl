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
        role TEXT NOT NULL CHECK(role IN ('student','teacher','admin')),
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
        teacher_comment TEXT,
        status TEXT DEFAULT 'active' CHECK(status IN ('active','deleted')),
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
        ai_match_score REAL,
        ai_suggestion TEXT,
        reviewer_id INTEGER REFERENCES users(id),
        final_status TEXT DEFAULT '待审核' CHECK(final_status IN ('待审核','建议通过','建议不通过','已通过','未通过','已撤回')),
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
    `)

    // 插入默认欢迎语配置
    await client.query(`
      INSERT INTO system_configs (config_key, config_value)
      VALUES ('welcome_message', '欢迎来到职面未来——就业模拟系统，2024级信息安全技术应用2班2026年春季学期一班一品专用系统。')
      ON CONFLICT (config_key) DO NOTHING
    `)

    // 创建简历岗位匹配度表
    await client.query(`
      CREATE TABLE IF NOT EXISTS job_resume_matches (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        match_score INTEGER NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
        match_label TEXT NOT NULL CHECK (match_label IN ('强烈推荐', '较适合', '一般', '不太适合')),
        match_reason TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(student_id, job_id)
      );

      CREATE INDEX IF NOT EXISTS idx_job_resume_matches_student_id ON job_resume_matches(student_id);
      CREATE INDEX IF NOT EXISTS idx_job_resume_matches_job_id ON job_resume_matches(job_id);
    `)

    console.log('Database initialized successfully')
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

// 导出清理函数供需要时使用（仅在需要时手动调用）
export { clearData, pool }
