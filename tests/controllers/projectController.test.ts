import * as controllers from '../../src/controllers/projectController'
import { getProject } from '../../src/controllers/projectController'
import { projectService as testedService, projectService } from '../../src/services/project-service'
import { createProjectDocument, PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { createPublicUser, createAuthenticatedUser } from '../schemas/user-schema'
import { describe, it, expect, jest } from '@jest/globals'
import { HTTP_STATUS_CODES } from '../../src/constants/http-status-codes'
import { createRequest, createResponse } from '../helpers/http-mocks'

describe('controllers/projectController', () => {
  const CURRENT_USER = createAuthenticatedUser()

  it('project controller passes a plain authenticated user and resource ID to its service', async () => {
    jest.spyOn(projectService, 'getProject').mockImplementation(async (user, projectId) => {
      expect(user).toBe(CURRENT_USER)
      expect(projectId).toBe('project-id')
      return { project: { id: projectId } } as Awaited<ReturnType<typeof projectService.getProject>>
    })
    const response = createResponse()
    await getProject(createRequest({ user: CURRENT_USER, params: { id: 'project-id' } }), response)
    expect(response.statusCode).toBe(HTTP_STATUS_CODES.OK)
    expect(response.body.data).toStrictEqual({ project: { id: 'project-id' } })
  })
})

describe('controllers/projectController response contracts', () => {

  it('createProject delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { project: createProjectDocument() } as Awaited<ReturnType<typeof testedService.createProject>>
    const operation = jest.spyOn(testedService, 'createProject').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.createProject(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.body)
    expect(response.statusCode).toBe(201)
    expect(response.body).toEqual({ success: true, message: 'Projet créé avec succès', data: result })
  })

  it('createProject converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'createProject').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.createProject(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la création du projet', error: undefined })
  })

  it('getProjects delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { projects: [createProjectDocument()] } as Awaited<ReturnType<typeof testedService.getProjects>>
    const operation = jest.spyOn(testedService, 'getProjects').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getProjects(request, response)
    expect(operation).toHaveBeenCalledWith(user)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Projets récupérés avec succès', data: result })
  })

  it('getProjects converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getProjects').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getProjects(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération des projets', error: undefined })
  })

  it('getProject converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getProject').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getProject(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération du projet', error: undefined })
  })

  it('updateProject delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { project: createProjectDocument() } as Awaited<ReturnType<typeof testedService.updateProject>>
    const operation = jest.spyOn(testedService, 'updateProject').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.updateProject(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Projet mis à jour avec succès', data: result })
  })

  it('updateProject converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'updateProject').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.updateProject(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la mise à jour du projet', error: undefined })
  })

  it('deleteProject delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = undefined as Awaited<ReturnType<typeof testedService.deleteProject>>
    const operation = jest.spyOn(testedService, 'deleteProject').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.deleteProject(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Projet supprimé avec succès', data: result })
  })

  it('deleteProject converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'deleteProject').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.deleteProject(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la suppression du projet', error: undefined })
  })

  it('addContributor delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = undefined as Awaited<ReturnType<typeof testedService.addContributor>>
    const operation = jest.spyOn(testedService, 'addContributor').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.addContributor(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Contributeur ajouté avec succès', data: result })
  })

  it('addContributor converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'addContributor').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.addContributor(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de l\'ajout du contributeur', error: undefined })
  })

  it('removeContributor delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = undefined as Awaited<ReturnType<typeof testedService.removeContributor>>
    const operation = jest.spyOn(testedService, 'removeContributor').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.removeContributor(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.params.id, request.params.userId)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Contributeur retiré avec succès', data: result })
  })

  it('removeContributor converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'removeContributor').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.removeContributor(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors du retrait du contributeur', error: undefined })
  })

  it('searchUsers delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice', page: '2' } })
    const result = { users: [createPublicUser()], hasMore: false } as Awaited<ReturnType<typeof testedService.searchUsers>>
    const operation = jest.spyOn(testedService, 'searchUsers').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.searchUsers(request, response)
    expect(operation).toHaveBeenCalledWith('Alice', 2)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Utilisateurs trouvés', data: result })
  })

  it('searchUsers converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'searchUsers').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.searchUsers(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la recherche d\'utilisateurs', error: undefined })
  })

})
