import { Request, Response }                    from 'express'
import { AuthRequest }                          from '../types'
import { AuthenticatedUser }                    from '../types/authenticated-user'
import { BUSINESS_ERROR_CODES }                 from '../constants/business-error-codes'
import { HTTP_STATUS_CODES }                    from '../constants/http-status-codes'
import { createBusinessError, isBusinessError } from './business-error'
import { sendError, sendServerError }           from './response'

const BUSINESS_ERROR_STATUS = Object.freeze({
  UNAUTHORIZED            : HTTP_STATUS_CODES.UNAUTHORIZED,
  INVALID_CREDENTIALS     : HTTP_STATUS_CODES.UNAUTHORIZED,
  INVALID_CURRENT_PASSWORD: HTTP_STATUS_CODES.UNAUTHORIZED,
  EMAIL_ALREADY_EXISTS    : HTTP_STATUS_CODES.CONFLICT,
  USER_ALREADY_MEMBER     : HTTP_STATUS_CODES.CONFLICT,
  USER_NOT_FOUND          : HTTP_STATUS_CODES.NOT_FOUND,
  PROJECT_NOT_FOUND       : HTTP_STATUS_CODES.NOT_FOUND,
  TASK_NOT_FOUND          : HTTP_STATUS_CODES.NOT_FOUND,
  COMMENT_NOT_FOUND       : HTTP_STATUS_CODES.NOT_FOUND,
  FORBIDDEN               : HTTP_STATUS_CODES.FORBIDDEN,
  CANNOT_REMOVE_OWNER     : HTTP_STATUS_CODES.BAD_REQUEST,
  INVALID_ASSIGNEES       : HTTP_STATUS_CODES.BAD_REQUEST
})

export const getAuthenticatedUser = (request: Request): AuthenticatedUser => {
  const user = (request as AuthRequest).user
  if (!user) {
    throw createBusinessError(BUSINESS_ERROR_CODES.UNAUTHORIZED, 'Utilisateur non authentifié')
  }
  return user
}

export const sendControllerError = (response: Response, error: unknown, fallbackMessage: string): void => {
  if (isBusinessError(error)) {
    sendError(response, error.message, error.code, BUSINESS_ERROR_STATUS[error.code])
    return
  }

    // Database and token errors may contain secrets; log only operation and error type.
  console.error('Controller operation failed', {
    operation: fallbackMessage,
    errorType: error instanceof Error ? error.name: typeof error
  })
  sendServerError(response, fallbackMessage)
}
