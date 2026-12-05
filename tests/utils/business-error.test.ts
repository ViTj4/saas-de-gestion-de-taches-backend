import { describe, expect, it } from '@jest/globals'
import { createBusinessError, isBusinessError } from '../../src/utils/business-error'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'

describe('utils/business-error', () => {
  describe('createBusinessError', () => {
    it('preserves the message and business code in a native Error', () => {
      const error = createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Access denied')
      expect(error).toBeInstanceOf(Error)
      expect(error.message).toBe('Access denied')
      expect(error.code).toBe('FORBIDDEN')
      expect(isBusinessError(error)).toBe(true)
    })
  })

  describe('isBusinessError', () => {
    it.each([null, undefined, new Error('Technical failure'), { code: 'FORBIDDEN' }])(
      'rejects non-business errors: %p', error => {
        expect(isBusinessError(error)).toBe(false)
      }
    )

    it('does not accept an inherited object property as a business code', () => {
      const error = Object.assign(new Error('Unknown'), { code: 'constructor' })
      expect(isBusinessError(error)).toBe(false)
    })
  })
})
