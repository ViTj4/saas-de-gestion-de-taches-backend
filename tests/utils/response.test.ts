import { describe, expect, it } from '@jest/globals'
import { sendSuccess, sendError, sendValidationError, sendServerError, sendAuthError } from '../../src/utils/response'
import { createResponse } from '../helpers/http-mocks'

describe('utils/response', () => {
  it('preserves the success envelope and optional data', () => {
    const response = createResponse()
    sendSuccess(response, 'Success')
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Success', data: undefined })
  })

  it('defaults a business error to HTTP 400', () => {
    const response = createResponse()
    sendError(response, 'Invalid')
    expect(response.statusCode).toBe(400)
    expect(response.body).toEqual({ success: false, message: 'Invalid', error: undefined })
  })

  it('preserves validation field errors', () => {
    const response = createResponse()
    const errors = [{ field: 'email', message: 'Invalid email' }]
    sendValidationError(response, 'Invalid input', errors)
    expect(response.body.data).toEqual({ errors })
    expect(response.statusCode).toBe(400)
  })

  it('supplies safe default server and authentication errors', () => {
    const serverResponse = createResponse()
    sendServerError(serverResponse)
    expect(serverResponse.statusCode).toBe(500)
    expect(serverResponse.body.message).toBe('Erreur interne du serveur')
    const authResponse = createResponse()
    sendAuthError(authResponse)
    expect(authResponse.statusCode).toBe(401)
    expect(authResponse.body.error).toBe('Authentication failed')
  })
})
