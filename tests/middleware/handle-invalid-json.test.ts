import { describe, it, expect } from '@jest/globals'
import { handleInvalidJson } from '../../src/middleware/handle-invalid-json'
import { createRequest, createResponse } from '../helpers/http-mocks'

describe('middleware/handle-invalid-json', () => {
  it('JSON syntax errors use the API validation response and other errors are forwarded', () => {
    const response = createResponse()
    let forwardedError: unknown
    const next = (error: unknown) => { forwardedError = error }
    handleInvalidJson({ type: 'entity.parse.failed', status: 400 }, createRequest(), response, next)
    expect(response.statusCode).toBe(400)
    expect(response.body.error).toBe('Validation failed')
    expect(forwardedError).toBe(undefined)
    const technicalError = new Error('Technical failure')
    handleInvalidJson(technicalError, createRequest(), createResponse(), next)
    expect(forwardedError).toBe(technicalError)
  })
})
