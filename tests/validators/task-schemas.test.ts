import { describe, it, expect } from '@jest/globals'
import { createTaskSchema, updateTaskSchema } from '../../src/validators/task-schemas'
import { createTaskBody } from '../schemas/task-body-schema'
import { VALID_OBJECT_ID } from '../schemas/user-schema'
import { validate, expectInvalid } from '../helpers/validation'

describe('validators/task-schemas', () => {
  for (const [schema, field, limit, base] of [[createTaskSchema, 'title', 200, { title: 'Task' }],
    [createTaskSchema, 'description', 1000, { title: 'Task' }]] as const) {
    it(`${field} respects its ${limit} character boundary`, () => {
      expect(validate({ body: schema }, {
        body: { ...base, [field]: 'x'.repeat(limit) }
      }).nextCalls).toBe(1)
      expectInvalid(validate({ body: schema }, {
        body: { ...base, [field]: 'x'.repeat(limit + 1) }
      }))
    })
  }

  it('tasks validate dates and assignees without coercing their types', () => {
    const body = createTaskBody()
    const result = validate({ body: createTaskSchema }, { body })
    expect(result.nextCalls).toBe(1)
    expect(result.request.body).toStrictEqual(body)
    for (const invalidFields of [
      { assigneeIds: ['invalid'] }, { assigneeIds: [false] },
      { assigneeIds: VALID_OBJECT_ID }, { priority: 'INVALID' },
      { dueDate: 123 }, { dueDate: 'tomorrow' }
    ]) {
      expectInvalid(validate({ body: createTaskSchema }, { body: { ...body, ...invalidFields } }))
    }
    for (const dueDate of ['', null]) {
      expect(validate({ body: updateTaskSchema }, { body: { dueDate } }).nextCalls).toBe(1)
    }
    expect(validate({ body: updateTaskSchema }, {
      body: { assigneeIds: [] }
    }).nextCalls).toBe(1)
    expectInvalid(validate({ body: updateTaskSchema }, { body: { status: 'UNKNOWN' } }))
  })
})
