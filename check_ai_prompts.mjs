import pg from 'pg'
const { Pool } = pg

const pool = new Pool({
  host: 'ybyp-postgresql.ns-29eqwqxf.svc',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'c7vzrp59',
})

async function check() {
  const client = await pool.connect()
  try {
    const tableCheck = await client.query(`
      SELECT table_name FROM information_schema.tables
      WHERE table_name = 'ai_prompts'
    `)
    console.log('Table exists:', tableCheck.rows.length > 0)
    
    if (tableCheck.rows.length > 0) {
      const dataCheck = await client.query('SELECT prompt_key, prompt_name FROM ai_prompts')
      console.log('Data count:', dataCheck.rows.length)
      console.log('Data:', dataCheck.rows)
    }
  } catch (err) {
    console.error('Error:', err.message)
  } finally {
    client.release()
    pool.end()
  }
}

check()
