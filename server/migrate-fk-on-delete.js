import { pool } from './src/db.js'

async function migrate() {
  const client = await pool.connect()
  try {
    console.log('开始迁移外键约束...')

    // 1. 删除旧的外键约束（如果存在）
    await client.query(`
      ALTER TABLE operation_logs
      DROP CONSTRAINT IF EXISTS operation_logs_user_id_fkey
    `)
    console.log('✓ 删除旧外键约束')

    // 2. 添加新的外键约束，带 ON DELETE SET NULL
    await client.query(`
      ALTER TABLE operation_logs
      ADD CONSTRAINT operation_logs_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE SET NULL
    `)
    console.log('✓ 添加新外键约束 (ON DELETE SET NULL)')

    console.log('\n迁移完成！')
  } catch (err) {
    console.error('迁移失败:', err)
    throw err
  } finally {
    client.release()
  }
}

migrate().then(() => {
  process.exit(0)
}).catch(err => {
  console.error(err)
  process.exit(1)
})
