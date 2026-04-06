import { pool } from './src/db.js'

async function migrate() {
  const client = await pool.connect()
  try {
    // 添加 initial_password 列（如果不存在）
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS initial_password TEXT
    `)
    console.log('✓ Column "initial_password" added or already exists')
    console.log('\nMigration completed!')
  } catch (e) {
    console.error('Migration failed:', e.message)
  } finally {
    client.release()
    pool.end()
  }
}

migrate()
