import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { authenticateToken, optionalAuth } from '../../src/middleware/auth'
import prisma from '../../src/lib/prisma'
import * as tokenUtils from '../../src/utils/jwt'
import { createNext, createRequest, createResponse } from '../helpers/http-mocks'
import { createUserDocument } from '../schemas/user-schema'

describe('middleware/auth', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  describe('authenticateToken', () => {
    it('supports a null display name without returning private fields', async () => {
      const user = { ...createUserDocument(), name: null }
      jest.spyOn(tokenUtils, 'verifyToken').mockReturnValue({ userId: user.id, email: user.email })
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user)
      const request = createRequest({ headers: { authorization: 'Bearer token' } })
      await authenticateToken(request, createResponse(), createNext())
      expect(request.user).toEqual({ id: user.id, email: user.email, name: undefined })
    })

    it('handles a non-Error verification failure as an authentication error', async () => {
      jest.spyOn(tokenUtils, 'verifyToken').mockImplementation(() => { throw 'Verification failed' })
      const response = createResponse()
      await authenticateToken(createRequest({ headers: { authorization: 'Bearer token' } }), response, createNext())
      expect(response.statusCode).toBe(401)
      expect(response.body.message).toBe('Erreur d\'authentification')
    })
    it('rejects a missing token before querying the database', async () => {
      const findUser = jest.spyOn(prisma.user, 'findUnique')
      const response = createResponse()
      const next = createNext()

      await authenticateToken(createRequest(), response, next)

      expect(response.statusCode).toBe(401)
      expect(findUser).not.toHaveBeenCalled()
      expect(next).not.toHaveBeenCalled()
    })

    it('attaches only public user fields after verifying the token', async () => {
      const user = createUserDocument()
      const verifyToken = jest.spyOn(tokenUtils, 'verifyToken').mockReturnValue({
        userId: user.id, email: user.email
      })
      const findUser = jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(user)
      const request = createRequest({ headers: { authorization: 'Bearer test-token' } })
      const next = createNext()

      await authenticateToken(request, createResponse(), next)

      expect(verifyToken).toHaveBeenCalledWith('test-token')
      expect(findUser).toHaveBeenCalledWith({
        where: { id: user.id }, select: { id: true, email: true, name: true }
      })
      expect(request.user).toStrictEqual({ id: user.id, email: user.email, name: user.name })
      expect(request.user).not.toHaveProperty('password')
      expect(next).toHaveBeenCalledTimes(1)
    })

    it('rejects a token whose user no longer exists', async () => {
      jest.spyOn(tokenUtils, 'verifyToken').mockReturnValue({ userId: 'missing-user', email: 'missing@example.com' })
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null)
      const response = createResponse()
      const next = createNext()

      await authenticateToken(
        createRequest({ headers: { authorization: 'Bearer test-token' } }), response, next
      )

      expect(response.statusCode).toBe(401)
      expect(next).not.toHaveBeenCalled()
    })

    it('rejects an invalid token without querying users', async () => {
      jest.spyOn(tokenUtils, 'verifyToken').mockImplementation(() => { throw new Error('Invalid token') })
      const findUser = jest.spyOn(prisma.user, 'findUnique')
      const response = createResponse()
      const next = createNext()

      await authenticateToken(
        createRequest({ headers: { authorization: 'Bearer invalid-token' } }), response, next
      )

      expect(response.statusCode).toBe(401)
      expect(findUser).not.toHaveBeenCalled()
      expect(next).not.toHaveBeenCalled()
    })
  })

  describe('optionalAuth', () => {
    it.each([true, false, null])('attaches an optional account when available, name=%p', async name => {
      const user = { ...createUserDocument(), name: name === null ? null : 'Alice' }
      jest.spyOn(tokenUtils, 'verifyToken').mockReturnValue({ userId: user.id, email: user.email })
      jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(name === false ? null : user)
      const request = createRequest({ headers: { authorization: 'Bearer token' } })
      const next = createNext()
      await optionalAuth(request, createResponse(), next)
      if (name === false) expect(request.user).toBeUndefined()
      else expect(request.user).toEqual({ id: user.id, email: user.email, name: user.name || undefined })
      expect(next).toHaveBeenCalledTimes(1)
    })
    it('continues anonymously when no token is provided', async () => {
      const request = createRequest()
      const next = createNext()

      await optionalAuth(request, createResponse(), next)

      expect(request.user).toBeUndefined()
      expect(next).toHaveBeenCalledTimes(1)
    })

    it('continues anonymously when token verification fails', async () => {
      jest.spyOn(tokenUtils, 'verifyToken').mockImplementation(() => { throw new Error('Invalid token') })
      const request = createRequest({ headers: { authorization: 'Bearer invalid-token' } })
      const next = createNext()

      await optionalAuth(request, createResponse(), next)

      expect(request.user).toBeUndefined()
      expect(next).toHaveBeenCalledTimes(1)
    })
  })
})
