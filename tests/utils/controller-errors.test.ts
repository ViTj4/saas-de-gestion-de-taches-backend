import { describe, expect, it, jest } from '@jest/globals'
import { getAuthenticatedUser, sendControllerError } from '../../src/utils/controller-errors'
import { createBusinessError } from '../../src/utils/business-error'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'
import { createRequest, createResponse } from '../helpers/http-mocks'
import { createAuthenticatedUser } from '../schemas/user-schema'

describe('utils/controller-errors', () => {
  describe('getAuthenticatedUser', () => {
    it('returns the user supplied by the authentication middleware', () => {
      const user = createAuthenticatedUser()
      expect(getAuthenticatedUser(createRequest({ user }))).toBe(user)
    })

    it('raises an authentication error when user context is absent', () => {
      expect(() => getAuthenticatedUser(createRequest())).toThrow(
        expect.objectContaining({ code: 'UNAUTHORIZED' })
      )
    })
  })

  describe('sendControllerError', () => {
    it('handles non-Error technical failures without exposing their value', () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined)
      const response = createResponse()
      sendControllerError(response, 'private failure details', 'Safe message')
      expect(response.statusCode).toBe(500)
      expect(response.body.message).toBe('Safe message')
      expect(JSON.stringify(response.body)).not.toContain('private failure details')
    })
    it('preserves a missing-resource business code and HTTP status', () => {
      const response = createResponse()
      const error = createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Task not found')
      sendControllerError(response, error, 'Unexpected error')
      expect(response.statusCode).toBe(404)
      expect(response.body).toStrictEqual({ success: false, message: 'Task not found', error: 'TASK_NOT_FOUND' })
    })
  })
})
