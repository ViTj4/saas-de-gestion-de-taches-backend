import * as controllers from '../../src/controllers/commentController'
import { commentService as testedService } from '../../src/services/comment-service'
import { createCommentDocument, PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { createRequest, createResponse } from '../helpers/http-mocks'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { describe, it, expect, jest } from '@jest/globals'

describe('controllers/commentController response contracts', () => {

  it('createComment delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { comment: createCommentDocument() } as Awaited<ReturnType<typeof testedService.createComment>>
    const operation = jest.spyOn(testedService, 'createComment').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.createComment(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId, request.body)
    expect(response.statusCode).toBe(201)
    expect(response.body).toEqual({ success: true, message: 'Commentaire créé avec succès', data: result })
  })

  it('createComment converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'createComment').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.createComment(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la création du commentaire', error: undefined })
  })

  it('getComments delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { comments: [createCommentDocument()] } as Awaited<ReturnType<typeof testedService.getComments>>
    const operation = jest.spyOn(testedService, 'getComments').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getComments(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Commentaires récupérés avec succès', data: result })
  })

  it('getComments converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getComments').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getComments(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération des commentaires', error: undefined })
  })

  it('getComment delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { comment: createCommentDocument() } as Awaited<ReturnType<typeof testedService.getComment>>
    const operation = jest.spyOn(testedService, 'getComment').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getComment(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId, request.params.commentId)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Commentaire récupéré avec succès', data: result })
  })

  it('getComment converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getComment').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getComment(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération du commentaire', error: undefined })
  })

  it('updateComment delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { comment: createCommentDocument() } as Awaited<ReturnType<typeof testedService.updateComment>>
    const operation = jest.spyOn(testedService, 'updateComment').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.updateComment(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId, request.params.commentId, request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Commentaire mis à jour avec succès', data: result })
  })

  it('updateComment converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'updateComment').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.updateComment(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la mise à jour du commentaire', error: undefined })
  })

  it('deleteComment delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = undefined as Awaited<ReturnType<typeof testedService.deleteComment>>
    const operation = jest.spyOn(testedService, 'deleteComment').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.deleteComment(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId, request.params.commentId)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Commentaire supprimé avec succès', data: result })
  })

  it('deleteComment converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'deleteComment').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.deleteComment(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la suppression du commentaire', error: undefined })
  })

})
