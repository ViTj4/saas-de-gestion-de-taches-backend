import { Response } from 'express'
import { jest } from '@jest/globals'
import { ApiResponse, AuthRequest } from '../../src/types'

export const createRequest = (overrides: Partial<AuthRequest> = {}): AuthRequest => ({
  headers: {},
  body: {},
  params: {},
  query: {},
  ...overrides
} as AuthRequest)

export const createResponse = () => {
  let payload: ApiResponse = { success: false, message: '' }
  const response = {
    statusCode: undefined as number | undefined,
    get body() { return payload },
    status(code: number) {
      response.statusCode = code
      return response
    },
    json(body: ApiResponse) {
      payload = body
      return response
    }
  }
  // This boundary supplies the Express methods used by the application, without a server.
  return response as typeof response & Response
}

export const createNext = () => jest.fn<(error?: unknown) => void>()
