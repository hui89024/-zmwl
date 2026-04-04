import { describe, it, before } from 'node:test'
import assert from 'node:assert'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'
import { createApp } from '../src/index.js'

let app

describe('auth', () => {
  before(() => {
    db.prepare("DELETE FROM users WHERE username LIKE 'test_%'").run()
    app = createApp()
  })

  it('should reject login with wrong password', async () => {
    const hash = await bcrypt.hash('right', 10)
    db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'student')").run('test_user1', hash)
    const res = await request(app).post('/api/auth/login').send({ username: 'test_user1', password: 'wrong' })
    assert.strictEqual(res.statusCode, 401)
  })

  it('should login with correct password', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'test_user1', password: 'right' })
    assert.strictEqual(res.statusCode, 200)
    assert.ok(res.body.token)
    assert.strictEqual(res.body.role, 'student')
  })
})
