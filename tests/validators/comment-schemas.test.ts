import { describe, it, expect } from '@jest/globals'
import { commentSchema } from '../../src/validators/comment-schemas'
import { validate, expectInvalid } from '../helpers/validation'

describe('validators/comment-schemas', () => {
  for (const [schema, field, limit, base] of [[commentSchema, 'content', 2000, {}]] as const) {
    it(`${field} respects its ${limit} character boundary`, () => {
      expect(validate({ body: schema }, {
        body: { ...base, [field]: 'x'.repeat(limit) }
      }).nextCalls).toBe(1)
      expectInvalid(validate({ body: schema }, {
        body: { ...base, [field]: 'x'.repeat(limit + 1) }
      }))
    })
  }

  it('comments reject empty, whitespace and non-string content', () => {
    for (const content of ['', '   ', 123, null, {}]) {
      expectInvalid(validate({ body: commentSchema }, { body: { content } }))
    }
  })
})
