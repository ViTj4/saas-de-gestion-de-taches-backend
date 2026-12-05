import { describe, it, expect } from '@jest/globals'
import { projectParamsSchema, taskParamsSchema, commentParamsSchema, contributorParamsSchema } from '../../src/validators/shared-schemas'
import { VALID_OBJECT_ID } from '../schemas/user-schema'
import { validate, expectInvalid } from '../helpers/validation'

describe('validators/shared-schemas', () => {
  it('all resource parameter schemas validate every MongoDB identifier', () => {
    for (const [schema, fields] of [
      [projectParamsSchema, ['id']], [taskParamsSchema, ['id', 'taskId']],
      [commentParamsSchema, ['id', 'taskId', 'commentId']],
      [contributorParamsSchema, ['id', 'userId']]
    ] as const) {
      const params = Object.fromEntries(fields.map(field => [field, VALID_OBJECT_ID]))
      expect(validate({ params: schema }, { params }).nextCalls).toBe(1)
      for (const field of fields) {
        expectInvalid(validate({ params: schema }, { params: { ...params, [field]: 'not-an-id' } }))
      }
    }
  })
})
