import { createServiceContext } from '../helpers/service-context'
import { PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { describe, it, expect } from '@jest/globals'
import { createCommentService } from '../../src/services/comment-service'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { createTestService } from '../helpers/service-mocks'
import { createCommentBody } from '../schemas/comment-body-schema'

describe('services/comment-service', () => {
  const CURRENT_USER = createAuthenticatedUser()

  it('comment updates enforce authorship even for project members', async () => {
    const service = createTestService(createCommentService, {
      database   : { comment: { findFirst: async () => ({ id: 'comment-id', authorId: 'another-user' }) } },
      permissions: { hasProjectAccess: async () => true }
    })
    await expect(service.updateComment(
      CURRENT_USER, 'project-id', 'task-id', 'comment-id',
      createCommentBody({ content: 'Updated comment' })
    )).rejects.toMatchObject({ code: BUSINESS_ERROR_CODES.FORBIDDEN })
  })
})

describe('services/comment-service complete workflows', () => {
  const user = createAuthenticatedUser()
  const setup = () => {
    const context = createServiceContext()
    return { context, service: createTestService(createCommentService, context) }
  }
  const operations = [
    ['create', (service: ReturnType<typeof createCommentService>) => service.createComment(user, PROJECT_ID, TASK_ID, { content: ' New comment ' })],
    ['list', (service: ReturnType<typeof createCommentService>) => service.getComments(user, PROJECT_ID, TASK_ID)],
    ['get', (service: ReturnType<typeof createCommentService>) => service.getComment(user, PROJECT_ID, TASK_ID, COMMENT_ID)],
    ['update', (service: ReturnType<typeof createCommentService>) => service.updateComment(user, PROJECT_ID, TASK_ID, COMMENT_ID, { content: ' Updated ' })],
    ['delete', (service: ReturnType<typeof createCommentService>) => service.deleteComment(user, PROJECT_ID, TASK_ID, COMMENT_ID)]
  ] as const

  it.each(operations)('executes the authorized %s workflow', async (name, run) => {
    const { context, service } = setup()
    const result = await run(service)
    if (name === 'list') expect(result).toHaveProperty('comments.0.id', COMMENT_ID)
    else if (name === 'delete') expect(context.database.comment.delete).toHaveBeenCalledWith({ where: { id: COMMENT_ID } })
    else expect(result).toHaveProperty('comment.id', COMMENT_ID)
    if (name === 'create') expect(context.database.comment.create).toHaveBeenCalledWith(expect.objectContaining({ data: { content: 'New comment', taskId: TASK_ID, authorId: user.id } }))
    if (name === 'update') expect(context.database.comment.update).toHaveBeenCalledWith(expect.objectContaining({ data: { content: 'Updated' } }))
  })

  it.each(operations)('denies %s to project outsiders', async (name, run) => {
    const { context, service } = setup()
    context.permissions.hasProjectAccess.mockResolvedValue(false)
    await expect(run(service)).rejects.toMatchObject({ code: 'FORBIDDEN' })
    expect(context.database.comment.create).not.toHaveBeenCalled()
    expect(context.database.comment.update).not.toHaveBeenCalled()
    expect(context.database.comment.delete).not.toHaveBeenCalled()
  })

  it.each(operations)('reports missing resources during %s', async (name, run) => {
    const { context, service } = setup()
    context.database.task.findFirst.mockResolvedValue(null)
    context.database.comment.findFirst.mockResolvedValue(null)
    await expect(run(service)).rejects.toMatchObject({ code: ['create', 'list'].includes(name) ? 'TASK_NOT_FOUND' : 'COMMENT_NOT_FOUND' })
  })

  it.each([true, false])('checks deletion rights for a non-author: canModify=%s', async canModify => {
    const { context, service } = setup()
    context.database.comment.findFirst.mockResolvedValue({ authorId: MEMBER_ID })
    context.permissions.canModifyTasks.mockResolvedValue(canModify)
    const operation = service.deleteComment(user, PROJECT_ID, TASK_ID, COMMENT_ID)
    if (canModify) await expect(operation).resolves.toBeUndefined()
    else await expect(operation).rejects.toMatchObject({ code: 'FORBIDDEN' })
  })
})
