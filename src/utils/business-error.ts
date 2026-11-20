import { BUSINESS_ERROR_CODES, BusinessErrorCode } from '../constants/business-error-codes'

export type BusinessError = Error & { code: BusinessErrorCode }

export const createBusinessError = (code: BusinessErrorCode, message: string): BusinessError => (
  Object.assign(new Error(message), { code })
)

export const isBusinessError = (error: unknown): error is BusinessError => (
  error instanceof Error &&
  'code' in error &&
  Object.prototype.hasOwnProperty.call(BUSINESS_ERROR_CODES, (error as BusinessError).code)
)
