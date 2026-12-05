import * as controllers from '../../src/controllers/authController'
import { register } from '../../src/controllers/authController'
import { authService as testedService, authService } from '../../src/services/auth-service'
import { PROJECT_ID, TASK_ID, COMMENT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { describe, it, expect, jest } from '@jest/globals'
import { createBusinessError } from '../../src/utils/business-error'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'
import { HTTP_STATUS_CODES } from '../../src/constants/http-status-codes'
import { createPublicUser, createAuthenticatedUser } from '../schemas/user-schema'
import { createRequest, createResponse } from '../helpers/http-mocks'
import { createRegisterBody } from '../schemas/auth-body-schema'

describe('controllers/authController', () => {
  it('registration controller delegates input and keeps HTTP 201 and response data', async () => {
    const userData = createRegisterBody({ email: 'alice@example.com', password: 'password' })
    const serviceResult = { user: createPublicUser(), token: 'test-token' }
    jest.spyOn(authService, 'register').mockImplementation(async data => {
      expect(data).toBe(userData)
      return serviceResult
    })
    const response = createResponse()
    await register(createRequest({ body: userData }), response)
    expect(response.statusCode).toBe(HTTP_STATUS_CODES.CREATED)
    expect(response.body).toStrictEqual({ success: true, message: 'Utilisateur créé avec succès', data: serviceResult })
  })

  it('controllers translate business failures without turning them into server errors', async () => {
    jest.spyOn(authService, 'register').mockImplementation(async () => {
      throw createBusinessError(BUSINESS_ERROR_CODES.EMAIL_ALREADY_EXISTS, 'Email already exists')
    })
    const response = createResponse()
    await register(createRequest(), response)
    expect(response.statusCode).toBe(HTTP_STATUS_CODES.CONFLICT)
    expect(response.body.error).toBe('EMAIL_ALREADY_EXISTS')
  })

  it('controllers do not expose technical error messages in responses or logs', async () => {
    const logs: unknown[][] = []
    jest.spyOn(console, 'error').mockImplementation((...args) => { logs.push(args) })
    jest.spyOn(authService, 'register').mockImplementation(async () => {
      throw new Error('mongodb://secret-credentials@database')
    })
    const response = createResponse()
    await register(createRequest(), response)
    expect(response.statusCode).toBe(HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR)
    expect(JSON.stringify(response.body).includes('secret-credentials')).toBe(false)
    expect(JSON.stringify(logs).includes('secret-credentials')).toBe(false)
  })
})

describe('controllers/authController response contracts', () => {

  it('login delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { user: createPublicUser(), token: 'test-token' } as Awaited<ReturnType<typeof testedService.login>>
    const operation = jest.spyOn(testedService, 'login').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.login(request, response)
    expect(operation).toHaveBeenCalledWith(request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Connexion réussie', data: result })
  })

  it('login converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'login').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.login(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la connexion', error: undefined })
  })

  it('getProfile delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { user: { ...createPublicUser(), updatedAt: new Date('2026-11-13T12:00:00Z') } } as Awaited<ReturnType<typeof testedService.getProfile>>
    const operation = jest.spyOn(testedService, 'getProfile').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.getProfile(request, response)
    expect(operation).toHaveBeenCalledWith(user)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Profil récupéré avec succès', data: result })
  })

  it('getProfile converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'getProfile').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.getProfile(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la récupération du profil', error: undefined })
  })

  it('updateProfile delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = { user: { ...createPublicUser(), updatedAt: new Date('2026-11-13T12:00:00Z') } } as Awaited<ReturnType<typeof testedService.updateProfile>>
    const operation = jest.spyOn(testedService, 'updateProfile').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.updateProfile(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Profil mis à jour avec succès', data: result })
  })

  it('updateProfile converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'updateProfile').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.updateProfile(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la mise à jour du profil', error: undefined })
  })

  it('updatePassword delegates validated inputs and preserves the success response', async () => {
    const user = createAuthenticatedUser()
    const request = createRequest({ user, body: { name: 'Name', title: 'Task', content: 'Comment', email: user.email, password: 'password' }, params: { id: PROJECT_ID, taskId: TASK_ID, commentId: COMMENT_ID, userId: MEMBER_ID }, query: { query: 'Alice' } })
    const result = undefined as Awaited<ReturnType<typeof testedService.updatePassword>>
    const operation = jest.spyOn(testedService, 'updatePassword').mockResolvedValueOnce(result)
    const response = createResponse()
    await controllers.updatePassword(request, response)
    expect(operation).toHaveBeenCalledWith(user, request.body)
    expect(response.statusCode).toBe(200)
    expect(response.body).toEqual({ success: true, message: 'Mot de passe mis à jour avec succès', data: result })
  })

  it('updatePassword converts technical service failures into the existing HTTP 500 response', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined)
    jest.spyOn(testedService, 'updatePassword').mockRejectedValueOnce(new Error('Database failure'))
    const response = createResponse()
    await controllers.updatePassword(createRequest({ user: createAuthenticatedUser() }), response)
    expect(response.statusCode).toBe(500)
    expect(response.body).toEqual({ success: false, message: 'Erreur lors de la mise à jour du mot de passe', error: undefined })
  })

})
