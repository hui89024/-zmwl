import { describe, it, before, after } from 'node:test'
import assert from 'node:assert'
import request from 'supertest'
import bcrypt from 'bcrypt'
import { db } from '../src/db.js'
import { createApp } from '../src/index.js'
import { signToken } from '../src/middleware/auth.js'

let app
let studentToken
let studentId
let resumeId
let adminId

describe('applications', () => {
  before(async () => {
    db.prepare("DELETE FROM applications WHERE student_id IN (SELECT id FROM users WHERE username LIKE 'test_app_%')").run()
    db.prepare("DELETE FROM resumes WHERE student_id IN (SELECT id FROM users WHERE username LIKE 'test_app_%')").run()
    db.prepare("DELETE FROM jobs WHERE title LIKE 'TestJob%'").run()
    db.prepare("DELETE FROM users WHERE username LIKE 'test_app_%'").run()

    app = createApp()
    const hash = await bcrypt.hash('pass', 10)
    const s = db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'student')").run('test_app_student', hash)
    studentId = s.lastInsertRowid
    studentToken = signToken({ id: studentId, role: 'student' })

    const a = db.prepare("INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')").run('test_app_admin', hash)
    adminId = a.lastInsertRowid
    const j = db.prepare("INSERT INTO jobs (title, company, admin_id) VALUES (?, ?, ?)").run('TestJob', 'TestCo', adminId)

    const r = db.prepare("INSERT INTO resumes (student_id, file_path, file_name, parsed_text, auto_score, adjusted_score) VALUES (?, 'x.pdf', 'x.pdf', 'text', 70, 70)").run(studentId)
    resumeId = r.lastInsertRowid
  })

  after(() => {
    db.prepare("DELETE FROM applications WHERE student_id IN (SELECT id FROM users WHERE username LIKE 'test_app_%')").run()
    db.prepare("DELETE FROM resumes WHERE student_id IN (SELECT id FROM users WHERE username LIKE 'test_app_%')").run()
    db.prepare("DELETE FROM jobs WHERE title LIKE 'TestJob%'").run()
    db.prepare("DELETE FROM users WHERE username LIKE 'test_app_%'").run()
  })

  it('should allow applying up to 5 jobs', async () => {
    for (let i = 0; i < 5; i++) {
      const extraJob = db.prepare("INSERT INTO jobs (title, company, admin_id) VALUES (?, ?, ?)").run(`TestJob-${i}`, 'TestCo', adminId)
      const res = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ job_id: extraJob.lastInsertRowid, resume_id: resumeId })
      assert.strictEqual(res.statusCode, 201)
    }
    const extraJob = db.prepare("INSERT INTO jobs (title, company, admin_id) VALUES (?, ?, ?)").run('TestJob-6', 'TestCo', adminId)
    const res = await request(app).post('/api/applications').set('Authorization', `Bearer ${studentToken}`).send({ job_id: extraJob.lastInsertRowid, resume_id: resumeId })
    assert.strictEqual(res.statusCode, 400)
    assert.ok(res.body.message.includes('5'))
  })
})
