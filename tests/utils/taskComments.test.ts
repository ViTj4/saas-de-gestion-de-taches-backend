import { describe, expect, it, jest } from '@jest/globals'
import prisma from '../../src/lib/prisma'
import { getTaskComments } from '../../src/utils/taskComments'
import { createCommentDocument, TASK_ID } from '../schemas/domain-documents'

describe('utils/taskComments', () => {
  it('returns chronologically ordered comments with public author details', async () => {
    const comment = createCommentDocument()
    const lookup = jest.spyOn(prisma.comment, 'findMany').mockResolvedValue([comment])
    await expect(getTaskComments(TASK_ID)).resolves.toEqual([{
      id: comment.id, content: comment.content, createdAt: comment.createdAt,
      updatedAt: comment.updatedAt, author: comment.author
    }])
    expect(lookup).toHaveBeenCalledWith(expect.objectContaining({ where: { taskId: TASK_ID }, orderBy: { createdAt: 'asc' } }))
  })
})
