import * as controllers from '../../src/controllers/taskController'
import { taskService as testedService } from '../../src/services/task-service'
import { createTaskDocument, PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { createRequest, createResponse } from '../helpers/http-mocks'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { describe, it, expect, jest } from '@jest/globals'

describe('controllers/taskController response contracts', () => {

  it('createTask delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { task: createTaskDocument() } as Awaited<ReturnType<typeof testedService.createTask>>
    const operation = jest.spyOn(testedService, 'createTask').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.createTask(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.body)
    expect(response.statusCode).toBe(201)
    expect(response.body).toEqual({ success: true, message: 'Tâche créée avec succès', data: result })
  })

  it('createTask converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'createTask').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.createTask(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la création de la tâche', error: undefined })
  })

  it('getTasks delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { tasks: [createTaskDocument()] } as Awaited<ReturnType<typeof testedService.getTasks>>
    const operation = jest.spyOn(testedService, 'getTasks').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getTasks(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Tâches récupérées avec succès', data: result })
  })

  it('getTasks converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getTasks').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getTasks(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération des tâches', error: undefined })
  })

  it('getTask delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { task: createTaskDocument() } as Awaited<ReturnType<typeof testedService.getTask>>
    const operation = jest.spyOn(testedService, 'getTask').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getTask(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Tâche récupérée avec succès', data: result })
  })

  it('getTask converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getTask').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getTask(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération de la tâche', error: undefined })
  })

  it('updateTask delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { task: createTaskDocument() } as Awaited<ReturnType<typeof testedService.updateTask>>
    const operation = jest.spyOn(testedService, 'updateTask').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.updateTask(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId, request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Tâche mise à jour avec succès', data: result })
  })

  it('updateTask converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'updateTask').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.updateTask(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la mise à jour de la tâche', error: undefined })
  })

  it('deleteTask delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = undefined as Awaited<ReturnType<typeof testedService.deleteTask>>
    const operation = jest.spyOn(testedService, 'deleteTask').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.deleteTask(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.taskId)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Tâche supprimée avec succès', data: result })
  })

  it('deleteTask converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'deleteTask').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.deleteTask(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la suppression de la tâche', error: undefined })
  })

})
