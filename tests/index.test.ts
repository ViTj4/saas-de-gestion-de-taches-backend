import { describe, expect, it } from '@jest/globals'
import { ErrorRequestHandler, RequestHandler } from 'express'
import { createServerContext } from './helpers/server-context'
import { createNext, createRequest, createResponse } from './helpers/http-mocks'

describe('index server startup and public endpoints', () => {
  it.each([
    { environment: undefined, port: undefined, expectedPort: 8000, expectedOrigins: ['http://localhost:8000', 'http://localhost:8001'] },
    { environment: 'development', port: '8100', expectedPort: '8100', expectedOrigins: ['http://localhost:8000', 'http://localhost:8001'] },
    { environment: 'production', port: '8200', expectedPort: '8200', expectedOrigins: ['https://votre-domaine.com'] }
  ])('registers routes and starts in environment $environment', async options => {
    const context = await createServerContext(options)
    expect(context.connect).toHaveBeenCalledTimes(1)
    expect(context.listen).toHaveBeenCalledWith(options.expectedPort)
    expect(context.corsOptions).toMatchObject({ origin: options.expectedOrigins, credentials: true })

    const health = context.routes.get('/health') as RequestHandler
    const healthResponse = createResponse()
    health(createRequest(), healthResponse, createNext())
    expect(healthResponse.statusCode).toBe(200)
    expect(healthResponse.body).toMatchObject({ success: true, environment: options.environment || 'development' })
    expect(healthResponse.body).toHaveProperty('timestamp', expect.any(String))

    const root = context.routes.get('/') as RequestHandler
    const rootResponse = createResponse()
    root(createRequest(), rootResponse, createNext())
    expect(rootResponse.statusCode).toBe(200)
    expect(rootResponse.body.data).toBeUndefined()
    expect(rootResponse.body).toHaveProperty('endpoints.auth.register', 'POST /auth/register')
    expect(context.routes.has('/users/search')).toBe(true)
    expect(context.middleware.map(args => args[0])).toEqual(expect.arrayContaining(['/auth', '/projects', '/dashboard', '/api-docs']))

    const notFound = context.middleware.find(args => args[0] === '*')?.[1] as RequestHandler
    const missingResponse = createResponse()
    notFound(createRequest(), missingResponse, createNext())
    expect(missingResponse.statusCode).toBe(404)
    expect(missingResponse.body.error).toBe('NOT_FOUND')

    const errorHandler = context.middleware[context.middleware.length - 1][0] as ErrorRequestHandler
    const errorResponse = createResponse()
    errorHandler(new Error('Technical failure'), createRequest(), errorResponse, createNext())
    expect(errorResponse.statusCode).toBe(500)
    expect(errorResponse.body.error).toBe(options.environment === 'development' ? 'Technical failure' : 'Internal server error')

    for (const signal of ['SIGINT', 'SIGTERM']) {
      const handler = context.signals.get(signal)
      expect(handler).toBeDefined()
      await handler?.()
    }
    expect(context.disconnect).toHaveBeenCalledTimes(2)
    expect(context.exit).toHaveBeenCalledTimes(2)
    expect(context.exit).toHaveBeenLastCalledWith(0)
  })

  it('does not listen when the initial database connection fails', async () => {
    const context = await createServerContext({ connectionFailure: new Error('Database unavailable') })
    expect(context.connect).toHaveBeenCalledTimes(1)
    expect(context.listen).not.toHaveBeenCalled()
    expect(context.exit).toHaveBeenCalledWith(1)
  })
})
