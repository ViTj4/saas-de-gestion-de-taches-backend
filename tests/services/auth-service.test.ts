import { createServiceContext } from '../helpers/service-context'

import { describe, it, expect } from '@jest/globals'
import { createAuthService } from '../../src/services/auth-service'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'

import { createRegisterBody, createLoginBody } from '../schemas/auth-body-schema'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { createTestService } from '../helpers/service-mocks'

describe('services/auth-service', () => {
  const CURRENT_USER = createAuthenticatedUser()

  it('registration service hashes the password and returns only public user data', async () => {
    let insertedData: unknown
    let passwordHashArguments: unknown[] | undefined
    const service = createTestService(createAuthService, {
      database: { user: {
        findUnique: async () => null,
        create    : async ({ data }: { data: Record<string, unknown> }) => {
          insertedData = data
          return { ...CURRENT_USER, createdAt: 'date' }
        }
      } },
      passwordHasher: { hash: async (...args: unknown[]) => {
        passwordHashArguments = args
        return 'hashed-password'
      } },
      tokenGenerator: (id: string, email: string) => `token:${id}:${email}`
    })
    const result = await service.register(createRegisterBody({ email: 'ALICE@example.com', password: 'password', name: ' Alice ' }))
    expect(passwordHashArguments).toStrictEqual(['password', 12])
    expect(insertedData).toStrictEqual({ email: 'alice@example.com', password: 'hashed-password', name: 'Alice' })
    expect(result.user).not.toHaveProperty('password')
    expect(result.token).toBe(`token:${CURRENT_USER.id}:${CURRENT_USER.email}`)
  })

  it('duplicate registration raises a business conflict before hashing or inserting', async () => {
    const service = createTestService(createAuthService, { database: { user: { findUnique: async () => CURRENT_USER } } })
    await expect(service.register({ email: CURRENT_USER.email, password: 'password' })).rejects.toMatchObject({
      code: BUSINESS_ERROR_CODES.EMAIL_ALREADY_EXISTS
    })
  })

  it('login uses the same invalid-credentials code for unknown users and incorrect passwords', async () => {
    for (const user of [null, { ...CURRENT_USER, password: 'hash' }]) {
      const service = createTestService(createAuthService, {
        database      : { user: { findUnique: async () => user } },
        passwordHasher: { compare: async () => false }
      })
      await expect(service.login(createLoginBody({ email: CURRENT_USER.email, password: 'wrong' }))).rejects.toMatchObject({
        code: BUSINESS_ERROR_CODES.INVALID_CREDENTIALS
      })
    }
  })

  it('profile updates reject another user email before writing', async () => {
    const service = createTestService(createAuthService, { database: { user: { findUnique: async () => ({ id: 'another-user' }) } } })
    await expect(service.updateProfile(CURRENT_USER, { email: 'another@example.com' })).rejects.toMatchObject({
      code: BUSINESS_ERROR_CODES.EMAIL_ALREADY_EXISTS
    })
  })
})

describe('services/auth-service complete workflows', () => {
  const user = createAuthenticatedUser()
  const setup = () => {
    const context = createServiceContext()
    return { context, service: createTestService(createAuthService, context) }
  }

  it('creates a nameless account with a null display name', async () => {
    const { context, service } = setup()
    context.database.user.findUnique.mockResolvedValue(null)
    await service.register({ email: 'ALICE@example.com', password: 'password' })
    expect(context.database.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { email: 'alice@example.com', password: 'hashed-password', name: null }
    }))
  })

  it('logs in with a valid password and never exposes its hash', async () => {
    const { context, service } = setup()
    const result = await service.login({ email: 'ALICE@example.com', password: 'password' })
    expect(context.passwordHasher.compare).toHaveBeenCalledWith('password', 'test-password-hash')
    expect(result.user).not.toHaveProperty('password')
    expect(result.token).toBe('test-token')
  })

  it('returns the authenticated profile and rejects missing context', async () => {
    const { service } = setup()
    await expect(service.getProfile(user)).resolves.toEqual({ user })
    await expect(service.getProfile(undefined)).rejects.toMatchObject({ code: 'USER_NOT_FOUND' })
  })

  it.each([
    [{}, {}],
    [{ email: 'ALICE@example.com' }, { email: 'alice@example.com' }],
    [{ name: ' Updated ', email: 'NEW@example.com' }, { name: 'Updated', email: 'new@example.com' }],
    [{ name: '' }, { name: null }]
  ])('updates only supplied profile fields: %p', async (data, expected) => {
    const { context, service } = setup()
    context.database.user.findUnique.mockResolvedValue(null)
    const result = await service.updateProfile(user, data)
    expect(context.database.user.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: user.id }, data: expected }))
    expect(result.user).toHaveProperty('id', user.id)
  })

  it('hashes and saves a new password after checking the current one', async () => {
    const { context, service } = setup()
    await service.updatePassword(user, { currentPassword: 'old', newPassword: 'new' })
    expect(context.passwordHasher.hash).toHaveBeenCalledWith('new', 12)
    expect(context.database.user.update).toHaveBeenCalledWith({ where: { id: user.id }, data: { password: 'hashed-password' } })
  })

  it.each(['missing user', 'incorrect password'])('rejects password changes for %s', async reason => {
    const { context, service } = setup()
    if (reason === 'missing user') context.database.user.findUnique.mockResolvedValue(null)
    else context.passwordHasher.compare.mockResolvedValue(false)
    await expect(service.updatePassword(user, { currentPassword: 'old', newPassword: 'new' })).rejects.toMatchObject({
      code: reason === 'missing user' ? 'USER_NOT_FOUND' : 'INVALID_CURRENT_PASSWORD'
    })
    expect(context.database.user.update).not.toHaveBeenCalled()
  })
})
