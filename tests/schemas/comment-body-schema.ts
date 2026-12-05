import { CreateCommentRequest } from '../../src/types'

export const createCommentBody = (overrides: Partial<CreateCommentRequest> = {}): CreateCommentRequest => ({
  content: 'Test comment',
  ...overrides
})
