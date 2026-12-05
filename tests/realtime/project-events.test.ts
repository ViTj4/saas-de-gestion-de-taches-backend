import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals'
import { EventEmitter } from 'node:events'
import { Response }     from 'express'
import {
  createProjectEventHub,
  projectEventHub,
  ProjectChange,
} from '../../src/services/project-event-hub'
import {
  createProjectEventsController,
  getEventTokenExpiration,
  streamProjectEvents,
} from '../../src/controllers/project-events-controller'
import {
  createProjectChangeMiddleware,
  getProjectRecipients,
  observeProjectChange,
} from '../../src/middleware/project-change-notifications'
import * as jwtUtils                 from '../../src/utils/jwt'
import prisma                        from '../../src/lib/prisma'
import { createRequest, createNext } from '../helpers/http-mocks'

const PROJECT_ID = 'a'.repeat(24)
const ACTOR_ID   = 'b'.repeat(24)
const MEMBER_ID  = 'c'.repeat(24)
const CHANGE     = { projectId: PROJECT_ID, actorId: ACTOR_ID }
const user       = { id: ACTOR_ID, email: 'actor@example.test' }
const request    = (overrides = {}) =>
  createRequest({
    user,
    params: { id: PROJECT_ID },
    method: 'PUT',
    path  : `/${PROJECT_ID}`,
    ...overrides,
  })
const createStreamResponse = () => {
  const response = Object.assign(new EventEmitter(), {
    statusCode  : 200,
    body        : undefined as unknown,
    headers     : {} as Record<string,                                         unknown>,
    write       : jest.fn<(chunk: string) => boolean>().mockReturnValue(true),
    end         : jest.fn<() => void>(),
    flushHeaders: jest.fn<() => void>(),
    setHeader(name: string, value: unknown) {
      response.headers[name] = value
      return response
    },
    status(code: number): Response {
      response.statusCode = code
      return response as unknown as Response
    },
    json(body: unknown): Response {
      response.body = body
      return response as unknown as Response
    },
  })
  return response as typeof response & Response
}
const settle = async () => {
  await Promise.resolve()
  await Promise.resolve()
  await Promise.resolve()
}

beforeEach(() => {
  jest.useFakeTimers()
  jest.setSystemTime(new Date('2026-12-04T12:00:00.000Z'))
})
afterEach(() => {
  jest.useRealTimers()
})

describe('project event audience and subscription lifecycle', () => {
  it('only delivers identifiers to the named recipients, deduplicates users and removes disconnected listeners', () => {
    const hub              = createProjectEventHub()
    const actor            = jest.fn<(change: ProjectChange) => void>()
    const member           = jest.fn<(change: ProjectChange) => void>()
    const outsider         = jest.fn<(change: ProjectChange) => void>()
    const closeActor       = hub.subscribe(ACTOR_ID, actor)
    const closeMember      = hub.subscribe(MEMBER_ID, member)
    const closeOtherMember = hub.subscribe(MEMBER_ID, outsider)
    hub.publish([ACTOR_ID, MEMBER_ID, MEMBER_ID, 'unknown'], CHANGE)
    expect(actor).toHaveBeenCalledTimes(1)
    expect(member).toHaveBeenCalledWith(CHANGE)
    closeMember()
    hub.publish([MEMBER_ID], CHANGE)
    expect(member).toHaveBeenCalledTimes(1)
    expect(outsider).toHaveBeenCalledTimes(2)
    closeOtherMember()
    closeActor()
    hub.publish([ACTOR_ID, MEMBER_ID], CHANGE)
    expect(actor).toHaveBeenCalledTimes(1)
  })
  it('selects minimal membership data under the acting user access predicate', async () => {
    const lookup = jest.spyOn(prisma.project, 'findFirst')
    lookup.mockResolvedValueOnce({
      ownerId: ACTOR_ID,
      members: [{ userId: ACTOR_ID }, { userId: MEMBER_ID }],
    } as never)
    expect(await getProjectRecipients(PROJECT_ID, ACTOR_ID)).toEqual([
      ACTOR_ID,
      MEMBER_ID,
    ])
    expect(lookup).toHaveBeenCalledWith({
      where: {
        id: PROJECT_ID,
        OR: [
          { ownerId: ACTOR_ID },
          { members: { some: { userId: ACTOR_ID } } },
        ],
      },
      select: { ownerId: true, members: { select: { userId: true } } },
    })
    lookup.mockResolvedValueOnce(null)
    expect(await getProjectRecipients(PROJECT_ID, ACTOR_ID)).toEqual([])
  })
})

describe('authenticated project streams', () => {
  it('derives expiry only from a verified token and rejects missing expiry', () => {
    expect(getEventTokenExpiration(request({ headers: {} }))).toBeNull()
    const verify = jest.spyOn(jwtUtils, 'verifyToken')
    verify.mockReturnValueOnce({ userId: ACTOR_ID, email: user.email })
    expect(
      getEventTokenExpiration(
        request({ headers: { authorization: 'Bearer token' } }),
      ),
    ).toBeNull()
    verify.mockReturnValueOnce({
      userId: ACTOR_ID,
      email : user.email,
      exp   : 1800000000,
    })
    expect(
      getEventTokenExpiration(
        request({ headers: { authorization: 'Bearer token' } }),
      ),
    ).toBe(1800000000000)
  })
  it.each([undefined, null, 0, Date.parse('2026-12-03T00:00:00.000Z')])(
    'refuses absent or expired session metadata %s',
    (expiration) => {
      const response = createStreamResponse()
      createProjectEventsController({
        getExpiration: () => expiration ?? null,
      })(request(), response)
      expect(response.statusCode).toBe(401)
      expect(response.flushHeaders).not.toHaveBeenCalled()
    },
  )
  it('refuses an unauthenticated user and verification failures before opening a stream', () => {
    const unauthenticated = createStreamResponse()
    createProjectEventsController({ getExpiration: () => Date.now() + 1000 })(
      request({ user: undefined }),
      unauthenticated,
    )
    expect(unauthenticated.statusCode).toBe(401)
    const invalid = createStreamResponse()
    createProjectEventsController({
      getExpiration: () => {
        throw new Error('Verification failed')
      },
    })(request(), invalid)
    expect(invalid.statusCode).toBe(401)
  })
  it('emits ready, lightweight heartbeats and changes without idle database reads, then cleans up on expiry', () => {
    jest
      .spyOn(jwtUtils, 'verifyToken')
      .mockReturnValue({
        userId: ACTOR_ID,
        email : user.email,
        exp   : (Date.now() + 61000) / 1000,
      })
    const response = createStreamResponse()
    const database = jest.spyOn(prisma.project, 'findFirst')
    streamProjectEvents(
      request({ headers: { authorization: 'Bearer token' } }),
      response,
    )
    expect(response.headers).toMatchObject({
      'Content-Type'     : 'text/event-stream; charset=utf-8',
      'Cache-Control'    : 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    })
    expect(response.write).toHaveBeenCalledWith('event: ready\ndata: {}\n\n')
    projectEventHub.publish([ACTOR_ID], CHANGE)
    expect(response.write).toHaveBeenCalledWith(
      `event: project-changed\ndata: ${JSON.stringify(CHANGE)}\n\n`,
    )
    jest.advanceTimersByTime(60000)
    expect(
      response.write.mock.calls.filter(
        ([value]) => value === ': keep-alive\n\n',
      ),
    ).toHaveLength(2)
    expect(database).not.toHaveBeenCalled()
    jest.advanceTimersByTime(1000)
    expect(response.write).toHaveBeenCalledWith(
      'event: session-expired\ndata: {}\n\n',
    )
    expect(response.end).toHaveBeenCalledTimes(1)
    const calls = response.write.mock.calls.length
    projectEventHub.publish([ACTOR_ID], CHANGE)
    jest.advanceTimersByTime(120000)
    expect(response.write).toHaveBeenCalledTimes(calls)
    expect(jest.getTimerCount()).toBe(0)
  })
  it.each(['close', 'error'])(
    'releases subscriptions and timers on response %s',
    (event) => {
      const response = createStreamResponse()
      const hub      = createProjectEventHub()
      createProjectEventsController({
        hub,
        getExpiration: () => Date.now() + 100000,
      })(request(), response)
      response.emit(event)
      hub.publish([ACTOR_ID], CHANGE)
      expect(response.write).toHaveBeenCalledTimes(1)
      expect(response.end).toHaveBeenCalledTimes(1)
      expect(jest.getTimerCount()).toBe(0)
    },
  )
  it('closes on initial backpressure and write exceptions without keeping timers', () => {
    for (const throws of [false, true]) {
      const response = createStreamResponse()
      response.write.mockImplementation(() => {
        if (throws) throw new Error('Connection closed')
        return false
      })
      createProjectEventsController({
        getExpiration: () => Date.now() + 10000,
      })(request(), response)
      expect(response.end).toHaveBeenCalledTimes(1)
      expect(jest.getTimerCount()).toBe(0)
    }
  })
  it('handles expiry backpressure idempotently and ignores late callbacks after cleanup', () => {
    const response                                  = createStreamResponse()
    let   listener: (change: ProjectChange) => void = () => undefined
    const unsubscribe                               = jest.fn<() => void>()
    const hub                                       = {
      publish  : () => undefined,
      subscribe: (
        _userId : string,
        callback: (change: ProjectChange) => void,
      ) => {
        listener = callback
        return unsubscribe
      },
    }
    response.write.mockImplementation(
      (value) => !value.includes('session-expired'),
    )
    createProjectEventsController({
      hub,
      getExpiration: () => Date.now() + 1000,
    })(request(), response)
    jest.advanceTimersByTime(1000)
    listener(CHANGE)
    expect(unsubscribe).toHaveBeenCalledTimes(1)
    expect(response.end).toHaveBeenCalledTimes(1)
    expect(response.write).toHaveBeenCalledTimes(2)
  })
})

describe('project mutation notifications', () => {
  it('does not inspect or publish unauthenticated requests', async () => {
    const recipients = jest.fn<() => Promise<string[]>>()
    const next       = createNext()
    await createProjectChangeMiddleware({ getRecipients: recipients })(
      request({ user: undefined }),
      createStreamResponse(),
      next,
    )
    expect(next).toHaveBeenCalledTimes(1)
    expect(recipients).not.toHaveBeenCalled()
  })
  it.each([200, 201, 500])(
    'publishes after completed or potentially partial writes (%s), including removed members',
    async (status) => {
      const hub        = createProjectEventHub()
      const listener   = jest.fn<(change: ProjectChange) => void>()
      const close      = hub.subscribe(MEMBER_ID, listener)
      const recipients = jest
        .fn<() => Promise<string[]>>()
        .mockResolvedValue([ACTOR_ID, MEMBER_ID])
      const response = createStreamResponse()
      await createProjectChangeMiddleware({ hub, getRecipients: recipients })(
        request(),
        response,
        createNext(),
      )
      expect(listener).not.toHaveBeenCalled()
      response.statusCode = status
      response.emit('finish')
      await settle()
      expect(listener).toHaveBeenCalledWith(CHANGE)
      expect(recipients).toHaveBeenCalledTimes(1)
      close()
    },
  )
  it.each([100, 400, 403])(
    'does not publish refused or validation-failed writes (%s)',
    async (status) => {
      const hub = {
        subscribe: () => () => undefined,
        publish  : jest.fn<() => void>(),
      }
      const response = createStreamResponse()
      await createProjectChangeMiddleware({
        hub,
        getRecipients: async () => [ACTOR_ID],
      })(request(), response, createNext())
      response.statusCode = status
      response.emit('finish')
      await settle()
      expect(hub.publish).not.toHaveBeenCalled()
    },
  )
  it('loads the new audience for additions and retains previous recipients', async () => {
    const hub = {
      subscribe: () => () => undefined,
      publish  : jest.fn<(ids: string[], change: ProjectChange) => void>(),
    }
    const recipients = jest
      .fn<() => Promise<string[]>>()
      .mockResolvedValueOnce([ACTOR_ID])
      .mockResolvedValueOnce([ACTOR_ID, MEMBER_ID])
    const response = createStreamResponse()
    await createProjectChangeMiddleware({ hub, getRecipients: recipients })(
      request({ method: 'POST', path: `/${PROJECT_ID}/contributors` }),
      response,
      createNext(),
    )
    response.emit('finish')
    await settle()
    expect(hub.publish).toHaveBeenCalledWith([ACTOR_ID, MEMBER_ID], CHANGE)
  })
  it.each([
    null,
    {},
    { data: {} },
    { data: { project: { id: 12 } } },
    { data: { project: { id: 'invalid' } } },
  ])('ignores malformed creation metadata %s', async (body) => {
    const response = createStreamResponse()
    const hub      = {
      subscribe: () => () => undefined,
      publish  : jest.fn<() => void>(),
    }
    await createProjectChangeMiddleware({ hub })(
      request({ params: {}, method: 'POST', path: '/' }),
      response,
      createNext(),
    )
    response.json(body)
    response.emit('finish')
    await settle()
    expect(response.body).toEqual(body)
    expect(hub.publish).not.toHaveBeenCalled()
  })
  it('publishes new projects after the response identifies their authorized audience', async () => {
    const hub = {
      subscribe: () => () => undefined,
      publish  : jest.fn<(ids: string[], change: ProjectChange) => void>(),
    }
    const response   = createStreamResponse()
    const recipients = jest
      .fn<() => Promise<string[]>>()
      .mockResolvedValue([ACTOR_ID, MEMBER_ID])
    await createProjectChangeMiddleware({ hub, getRecipients: recipients })(
      request({ params: {}, method: 'POST', path: '/' }),
      response,
      createNext(),
    )
    expect(recipients).not.toHaveBeenCalled()
    response.json({ data: { project: { id: PROJECT_ID } } })
    response.emit('finish')
    await settle()
    expect(hub.publish).toHaveBeenCalledWith([ACTOR_ID, MEMBER_ID], CHANGE)
  })
  it('uses the default publisher and logs failures without changing the mutation response', async () => {
    const warning = jest
      .spyOn(console, 'warn')
      .mockImplementation(() => undefined)
    const lookup = jest
      .spyOn(prisma.project, 'findFirst')
      .mockRejectedValue(new Error('Unavailable'))
    const response = createStreamResponse()
    const next     = createNext()
    await observeProjectChange(request(), response, next)
    expect(next).toHaveBeenCalledTimes(1)
    response.emit('finish')
    await settle()
    expect(lookup).toHaveBeenCalledTimes(2)
    expect(warning).toHaveBeenCalledWith('Project change notification failed.')
    expect(response.statusCode).toBe(200)
  })
  it('refreshes an initially empty audience and catches publication errors', async () => {
    const onError = jest.fn<() => void>()
    const hub     = {
      subscribe: () => () => undefined,
      publish  : () => {
        throw new Error('Transport failed')
      },
    }
    const recipients = jest
      .fn<() => Promise<string[]>>()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([ACTOR_ID])
    const response = createStreamResponse()
    await createProjectChangeMiddleware({
      hub,
      getRecipients: recipients,
      onError,
    })(
      request({ method: 'POST', path: `/${PROJECT_ID}/tasks` }),
      response,
      createNext(),
    )
    response.emit('finish')
    await settle()
    expect(recipients).toHaveBeenCalledTimes(2)
    expect(onError).toHaveBeenCalledTimes(1)
  })
})
