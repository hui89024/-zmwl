import '../src/db.js'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'

async function seed() {
  const exists = db.prepare("SELECT * FROM users WHERE username = 'admin'").get()
  if (exists) { console.log('Admin already exists'); process.exit(0) }
  const hash = await bcrypt.hash('admin123', 10)
  db.prepare("INSERT INTO users (username, password_hash, role, real_name) VALUES (?, ?, 'admin', '系统管理员')").run('admin', hash)
  console.log('Default admin created: admin / admin123')
  process.exit(0)
}
seed()
