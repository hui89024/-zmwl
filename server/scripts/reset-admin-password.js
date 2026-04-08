import { db } from '../src/db.js'
import bcrypt from 'bcrypt'

async function resetPassword() {
  try {
    const newPassword = 'admin123'
    const hash = await bcrypt.hash(newPassword, 10)

    await db.prepare("UPDATE users SET password_hash = $1 WHERE username = 'admin'").run(hash)

    console.log('Admin password reset successfully!')
    console.log('Username: admin')
    console.log('Password: admin123')
  } catch (err) {
    console.error('Error:', err.message)
  }
  process.exit(0)
}

resetPassword()
