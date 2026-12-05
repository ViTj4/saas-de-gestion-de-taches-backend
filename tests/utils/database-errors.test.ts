import { describe, expect, it } from '@jest/globals'
import { isUniqueConstraintError } from '../../src/utils/database-errors'

describe('utils/database-errors', () => {
  describe('isUniqueConstraintError', () => {
    it('recognizes the Prisma unique-index conflict code', () => {
      expect(isUniqueConstraintError({ code: 'P2002' })).toBe(true)
    })

    it.each([null, undefined, 'P2002', { code: 'P1001' }, new Error('Connection failed')])(
      'does not swallow unrelated failures: %p', error => {
        expect(isUniqueConstraintError(error)).toBe(false)
      }
    )
  })
})
