import { jest } from '@jest/globals'
import { Application, RequestHandler } from 'express'
import { CorsOptions } from 'cors'
import { Server } from 'node:http'

type ServerOptions = {
  environment?: string
  port?: string
  connectionFailure?: Error
}

/** Exercise startup registration while keeping ports, process signals and MongoDB isolated. */
export const createServerContext = async (options: ServerOptions = {}) => {
  const context = {
    routes: new Map<string, RequestHandler>(),
    middleware: [] as unknown[][],
    signals: new Map<string, () => Promise<void>>(),
    corsOptions: undefined as CorsOptions | undefined,
    connect: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    disconnect: jest.fn<() => Promise<void>>().mockResolvedValue(undefined),
    listen: jest.fn<(port: unknown) => void>(),
    exit: jest.fn<(code?: string | number | null) => void>()
  }
  if (options.connectionFailure) context.connect.mockRejectedValue(options.connectionFailure)
  const environment = { ...process.env }
  delete environment.NODE_ENV
  delete environment.PORT
  if (options.environment !== undefined) environment.NODE_ENV = options.environment
  if (options.port !== undefined) environment.PORT = options.port
  jest.replaceProperty(process, 'env', environment)
  jest.spyOn(console, 'log').mockImplementation(() => undefined)
  jest.spyOn(console, 'error').mockImplementation(() => undefined)
  jest.spyOn(process, 'exit').mockImplementation(((code?: string | number | null) => {
    context.exit(code)
  }) as typeof process.exit)
  jest.spyOn(process, 'on').mockImplementation(((event: string, handler: () => Promise<void>) => {
    context.signals.set(event, handler)
    return process
  }) as typeof process.on)

  await jest.isolateModulesAsync(async () => {
    const express = require('express') as typeof import('express')
    const dotenv = require('dotenv') as typeof import('dotenv')
    const database = (require('../../src/lib/prisma') as typeof import('../../src/lib/prisma')).default
    jest.spyOn(dotenv, 'config').mockReturnValue({ parsed: {} })
    jest.spyOn(database, '$connect').mockImplementation(context.connect)
    jest.spyOn(database, '$disconnect').mockImplementation(context.disconnect)
    const originalGet = express.application.get
    const originalUse = express.application.use
    jest.spyOn(express.application, 'get').mockImplementation((function (this: Application, ...args: unknown[]) {
      if (args.length > 1 && typeof args[0] === 'string') context.routes.set(args[0], args[1] as RequestHandler)
      return Reflect.apply(originalGet, this, args)
    }) as typeof originalGet)
    jest.spyOn(express.application, 'use').mockImplementation((function (this: Application, ...args: unknown[]) {
      context.middleware.push(args)
      return Reflect.apply(originalUse, this, args)
    }) as typeof originalUse)
    jest.spyOn(express.application, 'listen').mockImplementation(((...args: unknown[]) => {
      context.listen(args[0])
      const onListening = args[1] as () => void
      onListening()
      return {} as Server
    }) as typeof express.application.listen)

    jest.doMock('cors', () => {
      const cors = jest.requireActual<typeof import('cors')>('cors')
      return {
        __esModule: true,
        default: (corsOptions: CorsOptions) => {
          context.corsOptions = corsOptions
          return cors(corsOptions)
        }
      }
    })
    try {
      require('../../src/index')
      await Promise.resolve()
      await Promise.resolve()
    } finally {
      jest.dontMock('cors')
    }
  })
  return context
}
