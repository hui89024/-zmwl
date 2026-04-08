import { db } from '../src/db.js'

async function checkUsers() {
  try {
    const users = await db.prepare("SELECT id, username, role, real_name FROM users LIMIT 10").all()
    console.log('Users in database:', users.length)
    console.log(users)
  } catch (err) {
    console.error('Error:', err.message)
  }
  process.exit(0)
}

checkUsers()
