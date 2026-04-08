import { db } from '../src/db.js'
import bcrypt from 'bcrypt'

async function testLogin() {
  try {
    const user = await db.prepare("SELECT * FROM users WHERE username = 'admin'").get()
    if (!user) {
      console.log('Admin user not found')
      process.exit(1)
    }

    console.log('Admin user found:', {
      id: user.id,
      username: user.username,
      role: user.role,
      hasPasswordHash: !!user.password_hash
    })

    // Test password
    const testPasswords = ['admin', 'admin123', '123456', 'password']

    for (const pwd of testPasswords) {
      const valid = await bcrypt.compare(pwd, user.password_hash)
      console.log(`Password '${pwd}': ${valid ? '✓ CORRECT' : '✗ wrong'}`)
    }

  } catch (err) {
    console.error('Error:', err.message)
  }
  process.exit(0)
}

testLogin()
