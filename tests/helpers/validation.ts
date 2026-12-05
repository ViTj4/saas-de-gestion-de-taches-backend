import { expect } from '@jest/globals'
import { Schema } from 'joi'
import { AuthRequest } from '../../src/types'
import { validateRequest } from '../../src/middleware/validate-request'
import { createNext, createRequest, createResponse } from './http-mocks'

type RequestSection = 'body' | 'params' | 'query'

export const validate = (
  schemas: Partial<Record<RequestSection, Schema>>,
  input: Partial<Record<RequestSection, unknown>>
) => {
  const request = createRequest(input as Partial<AuthRequest>)
  const response = createResponse()
  const next = createNext()
  validateRequest(schemas)(request, response, next)
  return { request, response, nextCalls: next.mock.calls.length }
}

export const expectInvalid = (result: ReturnType<typeof validate>) => {
  expect(result.nextCalls).toBe(0)
  expect(result.response.statusCode).toBe(400)
  expect(result.response.body.success).toBe(false)
  expect(result.response.body.error).toBe('Validation failed')
  const errors = result.response.body.data.errors as { field: string, message: string }[]
  expect(errors.length).toBeGreaterThan(0)
  errors.forEach(error => {
    expect(Object.keys(error).sort()).toStrictEqual(['field', 'message'])
  })
}
