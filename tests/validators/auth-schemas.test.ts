import { describe, it, expect } from '@jest/globals'
import { registerSchema, loginSchema, updateProfileSchema, updatePasswordSchema } from '../../src/validators/auth-schemas'
import { createRegisterBody, createLoginBody, createPasswordBody } from '../schemas/auth-body-schema'
import { validate, expectInvalid } from '../helpers/validation'

describe('validators/auth-schemas', () => {
  const VALID_REGISTRATION = createRegisterBody()

  for (const [field, invalidValue] of [
    ['name', 123], ['name', {}], ['name', []], ['name', false],
    ['email', 123], ['email', { $ne: null }], ['email', 'invalid'],
    ['password', 123], ['password', ['P@ssword123']], ['password', 'weak']
  ] as const) {
    it(`registration rejects ${field} with value ${JSON.stringify(invalidValue)}`, () => {
      const result = validate({ body: registerSchema }, {
        body: { ...VALID_REGISTRATION, [field]: invalidValue }
      })
      expectInvalid(result)
      expect(result.response.body.data.errors[0].field).toBe(field)
    })
  }

  it('registration keeps the existing optional name contract', () => {
    for (const name of [undefined, '', null]) {
      expect(validate({ body: registerSchema }, {
        body: { ...VALID_REGISTRATION, name }
      }).nextCalls).toBe(1)
    }
  })

  it('login accepts existing passwords without reapplying registration strength rules', () => {
    expect(validate({ body: loginSchema }, {
      body: createLoginBody({ email: 'legacy@example.com', password: 'old' })
    }).nextCalls).toBe(1)
    expectInvalid(validate({ body: loginSchema }, {
      body: { email: { $ne: null }, password: true }
    }))
  })

  it('password change rejects an unchanged password', () => {
    expectInvalid(validate({ body: updatePasswordSchema }, {
      body: createPasswordBody({ newPassword: 'P@ssword123' })
    }))
    expect(validate({ body: updatePasswordSchema }, {
      body: createPasswordBody({ currentPassword: 'legacy' })
    }).nextCalls).toBe(1)
  })

  it('profile updates preserve optional fields and reject invalid string types', () => {
    expect(validate({ body: updateProfileSchema }, { body: {} }).nextCalls).toBe(1)
    expectInvalid(validate({ body: updateProfileSchema }, { body: { name: null } }))
    expectInvalid(validate({ body: updateProfileSchema }, { body: { email: 123 } }))
  })
})
