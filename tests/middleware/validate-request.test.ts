import { describe, it, expect } from '@jest/globals'
import { registerSchema } from '../../src/validators/auth-schemas'
import { createTaskSchema } from '../../src/validators/task-schemas'
import { projectParamsSchema } from '../../src/validators/shared-schemas'
import { createRegisterBody } from '../schemas/auth-body-schema'
import { validate, expectInvalid } from '../helpers/validation'

describe('middleware/validate-request', () => {
  const VALID_REGISTRATION = createRegisterBody()

  it('registration trims the name, preserves credentials and removes ignored extra keys', () => {
    const result = validate({ body: registerSchema }, {
      body: { ...VALID_REGISTRATION, name: '  Alice Martin  ', role: 'ADMIN' }
    })
    expect(result.nextCalls).toBe(1)
    expect(result.request.body).toStrictEqual(VALID_REGISTRATION)
  })

  for (const body of [undefined, null, [], 'invalid', 42, {}]) {
    it(`registration safely rejects invalid request body ${JSON.stringify(body)}`, () => {
      expectInvalid(validate({ body: registerSchema }, { body }))
    })
  }

  it('registration reports every error without returning the submitted password', () => {
    const result = validate({ body: registerSchema }, {
      body: { email: 'invalid', password: 'secret-invalid', name: 123 }
    })
    expectInvalid(result)
    expect(result.response.body.data.errors.length).toBe(3)
    expect(JSON.stringify(result.response.body).includes('secret-invalid')).toBe(false)
  })

  it('invalid requests never publish partially sanitized data or call the controller', () => {
    const body   = { title: '  Task  ' }
    const result = validate({ body: createTaskSchema, params: projectParamsSchema }, {
      body, params: { id: 'invalid' }
    })
    expectInvalid(result)
    expect(result.request.body).toBe(body)
    expect(result.request.body.title).toBe('  Task  ')
  })
})
