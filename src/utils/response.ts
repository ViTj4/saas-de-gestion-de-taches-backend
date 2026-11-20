import { Response }                     from 'express'
import { ApiResponse, ValidationError } from '../types'
import { HTTP_STATUS_CODES }            from '../constants/http-status-codes'

export const sendSuccess = <T>(
response   : Response,
message    : string,
data      ?: T,
statusCode : number = HTTP_STATUS_CODES.OK
)          : void => {
  const body: ApiResponse<T> = { success: true, message, data }
  response.status(statusCode).json(body)
}

export const sendError = (
response   : Response,
message    : string,
error     ?: string,
statusCode : number = HTTP_STATUS_CODES.BAD_REQUEST
)          : void => {
  const body: ApiResponse = { success: false, message, error }
  response.status(statusCode).json(body)
}

export const sendValidationError = (
response: Response,
message : string,
errors  : ValidationError[]
)       : void => {
  const body: ApiResponse = {
    success: false,
    message,
    error: 'Validation failed',
    data : { errors }
  }
  response.status(HTTP_STATUS_CODES.BAD_REQUEST).json(body)
}

export const sendServerError = (
  response: Response,
  message = 'Erreur interne du serveur',
error?: string
)     : void => {
  sendError(response, message, error, HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR)
}

export const sendAuthError = (
  response: Response,
  message = 'Non autoris\u00e9'
): void => {
  sendError(response, message, 'Authentication failed', HTTP_STATUS_CODES.UNAUTHORIZED)
}
