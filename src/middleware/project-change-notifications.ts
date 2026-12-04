import { NextFunction, Response } from 'express'
import { AuthRequest } from '../types'
import prisma from '../lib/prisma'
import { projectEventHub } from '../services/project-event-hub'
import { HTTP_STATUS_CODES } from '../constants/http-status-codes'

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i

export const getProjectRecipients = async (
  projectId: string,
  actorId: string,
): Promise<string[]> => {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [{ ownerId: actorId }, { members: { some: { userId: actorId } } }],
    },
    select: { ownerId: true, members: { select: { userId: true } } },
  })
  return project
    ? [
        ...new Set([
          project.ownerId,
          ...project.members.map((member) => member.userId),
        ]),
      ]
    : []
}

const reportNotificationError = () =>
  console.warn('Project change notification failed.')

/** One audience lookup per write; no database reads on heartbeats or idle subscriptions. */
export const createProjectChangeMiddleware =
  ({
    getRecipients = getProjectRecipients,
    hub = projectEventHub,
    onError = reportNotificationError,
  } = {}) =>
  async (
    request: AuthRequest,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    const actorId = request.user?.id
    if (!actorId) {
      next()
      return
    }
    const projectId = request.params.id
    const needsPostWriteAudience =
      !projectId ||
      (request.method === 'POST' && request.path.endsWith('/contributors'))
    let createdId: string | undefined
    let previousRecipients: string[] = []
    if (projectId) {
      try {
        previousRecipients = await getRecipients(projectId, actorId)
      } catch {
        onError()
      }
    } else {
      const originalJson = response.json.bind(response)
      response.json = (body: unknown) => {
        const candidate = (
          body as { data?: { project?: { id?: unknown } } } | null
        )?.data?.project?.id
        if (typeof candidate === 'string' && PROJECT_ID_PATTERN.test(candidate))
          createdId = candidate
        return originalJson(body)
      }
    }
    response.once('finish', () => {
      const isSuccess =
        response.statusCode >= HTTP_STATUS_CODES.OK && response.statusCode < 300
      const mayHavePartiallyWritten =
        response.statusCode >= HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR
      const changedId = projectId ?? createdId
      if (!changedId || (!isSuccess && !mayHavePartiallyWritten)) return
      const notify = async () => {
        let recipients = previousRecipients
        if (needsPostWriteAudience || !recipients.length) {
          recipients = [
            ...new Set([
              ...recipients,
              ...(await getRecipients(changedId, actorId)),
            ]),
          ]
        }
        // Previous members also receive this ID so a removal/deletion clears their stale cache.
        hub.publish(recipients, { projectId: changedId, actorId })
      }
      notify().catch(onError)
    })
    next()
  }

export const observeProjectChange = createProjectChangeMiddleware()
