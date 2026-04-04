import { describe, it } from 'node:test'
import assert from 'node:assert'
import { calculateInterviewTotal, calculateFinalScore } from '../src/utils/score.js'

describe('score utils', () => {
  it('calculates interview total as average of four dimensions', () => {
    const total = calculateInterviewTotal({ expression_score: 80, knowledge_score: 90, adaptability_score: 70, professionalism_score: 60 })
    assert.strictEqual(total, 75)
  })

  it('calculates final score with 30% resume and 70% interview', () => {
    const final = calculateFinalScore(80, 90)
    assert.strictEqual(final, 87)
  })
})
