import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { generateToken, verifyToken, extractTokenFromHeader } from '../../src/utils/jwt'
import { createAuthenticatedUser } from '../schemas/user-schema'

describe('utils/jwt', () => {
  const user = createAuthenticatedUser()
  beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, JWT_SECRET: randomBytes(32).toString('hex') })
    delete process.env.JWT_EXPIRES_IN
  })

  describe('generateToken', () => {
    it.each([undefined, '1h'])('signs verifiable identity claims with expiration %s', expiration => {
      if (expiration) process.env.JWT_EXPIRES_IN = expiration
      const token = generateToken(user.id, user.email)
      const decoded = verifyToken(token)
      expect(decoded).toMatchObject({ userId: user.id, email: user.email })
      expect((decoded.exp as number) - (decoded.iat as number)).toBe(expiration ? 3600 : 7 * 24 * 3600)
    })

    it('requires a signing secret', () => {
      delete process.env.JWT_SECRET
      expect(() => generateToken(user.id, user.email)).toThrow('JWT_SECRET is not defined')
    })
  })

  describe('verifyToken', () => {
    it('requires a verification secret', () => {
      delete process.env.JWT_SECRET
      expect(() => verifyToken('invalid')).toThrow('JWT_SECRET is not defined')
    })

    it('reports an expired token', () => {
      const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET as string, { expiresIn: -1 })
      expect(() => verifyToken(token)).toThrow('Token expiré')
    })

    it('reports a malformed token', () => {
      expect(() => verifyToken('invalid')).toThrow('Token invalide')
    })

    it('normalizes unexpected verification errors', () => {
      jest.spyOn(jwt, 'verify').mockImplementation(() => { throw new Error('Technical failure') })
      expect(() => verifyToken('token')).toThrow('Erreur de vérification du token')
    })
  })

  describe('extractTokenFromHeader', () => {
    it.each([undefined, '', 'Bearer', 'Basic token', 'Bearer too many parts'])('rejects malformed headers: %s', header => {
      expect(extractTokenFromHeader(header)).toBeNull()
    })

    it('extracts the bearer token', () => {
      expect(extractTokenFromHeader('Bearer token')).toBe('token')
    })
  })
})
