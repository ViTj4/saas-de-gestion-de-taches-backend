import * as controllers from '../../src/controllers/dashboardController'
import { dashboardService as testedService } from '../../src/services/dashboard-service'
import { createProjectDocument, createTaskDocument, PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { createRequest, createResponse } from '../helpers/http-mocks'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { describe, it, expect, jest } from '@jest/globals'

describe('controllers/dashboardController response contracts', () => {

  it('getAssignedTasks delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { tasks: [createTaskDocument()] } as Awaited<ReturnType<typeof testedService.getAssignedTasks>>
    const operation = jest.spyOn(testedService, 'getAssignedTasks').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getAssignedTasks(request, response)
    expect(operation).toHaveBeenCalledWith(user)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Tâches assignées récupérées', data: result })
  })

  it('getAssignedTasks converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getAssignedTasks').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getAssignedTasks(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération des tâches assignées', error: undefined })
  })

  it('getProjectsWithTasks delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { projects: [createProjectDocument()] } as Awaited<ReturnType<typeof testedService.getProjectsWithTasks>>
    const operation = jest.spyOn(testedService, 'getProjectsWithTasks').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getProjectsWithTasks(request, response)
    expect(operation).toHaveBeenCalledWith(user)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Projets avec tâches récupérés', data: result })
  })

  it('getProjectsWithTasks converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getProjectsWithTasks').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getProjectsWithTasks(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération des projets avec tâches', error: undefined })
  })

  it('getDashboardStats delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { stats: { tasks: { total: 0, urgent: 0, overdue: 0, byStatus: {} }, projects: { total: 0 } } } as Awaited<ReturnType<typeof testedService.getDashboardStats>>
    const operation = jest.spyOn(testedService, 'getDashboardStats').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getDashboardStats(request, response)
    expect(operation).toHaveBeenCalledWith(user)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Statistiques du tableau de bord récupérées', data: result })
  })

  it('getDashboardStats converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getDashboardStats').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getDashboardStats(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération des statistiques', error: undefined })
  })

})
