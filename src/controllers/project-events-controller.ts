import { Response } from 'express'
import { AuthRequest } from '../types'
import { extractTokenFromHeader, verifyToken } from '../utils/jwt'
import { sendAuthError } from '../utils/response'
import { projectEventHub } from '../services/project-event-hub'

const HEARTBEAT_INTERVAL_MS = 30000
const MAX_TIMER_DELAY_MS = 2147483647

export const getEventTokenExpiration = (
  request: AuthRequest,
): number | null => {
  const token = extractTokenFromHeader(request.headers.authorization)
  if (!token) return null
  const payload = verifyToken(token)
  return Number.isFinite(payload.exp) ? (payload.exp as number) * 1000 : null
}

export const createProjectEventsController =
  ({ hub = projectEventHub, getExpiration = getEventTokenExpiration } = {}) =>
  (request: AuthRequest, response: Response): void => {
    let expiresAt: number | null
    try {
      expiresAt = getExpiration(request)
    } catch {
      sendAuthError(response, 'Session expirée ou invalide')
      return
    }
    if (!request.user || !expiresAt || expiresAt <= Date.now()) {
      sendAuthError(response, 'Session expirée ou invalide')
      return
    }
    response.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    response.setHeader('Cache-Control', 'no-store, no-transform')
    response.setHeader('X-Accel-Buffering', 'no')
    let isClosed = false
    let heartbeat: ReturnType<typeof setInterval> | undefined
    let expiration: ReturnType<typeof setTimeout> | undefined
    const unsubscribe = hub.subscribe(request.user.id, (change) =>
      send('project-changed', change),
    )
    function close() {
      if (isClosed) return
      isClosed = true
      unsubscribe()
      clearInterval(heartbeat)
      clearTimeout(expiration)
      response.off('close', close)
      response.off('error', close)
      response.end()
    }
    function write(value: string) {
      if (isClosed) return false
      try {
        // Do not retain queues for slow or disconnected consumers.
        if (!response.write(value)) {
          close()
          return false
        }
        return true
      } catch {
        close()
        return false
      }
    }
    function send(event: string, value: unknown) {
      return write(`event: ${event}\ndata: ${JSON.stringify(value)}\n\n`)
    }
    function scheduleExpiration() {
      const remaining = (expiresAt as number) - Date.now()
      if (remaining <= 0) {
        send('session-expired', {})
        close()
        return
      }
      expiration = setTimeout(
        scheduleExpiration,
        Math.min(remaining, MAX_TIMER_DELAY_MS),
      )
    }
    response.once('close', close)
    response.once('error', close)
    response.flushHeaders()
    if (!send('ready', {})) return
    heartbeat = setInterval(
      () => write(': keep-alive\n\n'),
      HEARTBEAT_INTERVAL_MS,
    )
    scheduleExpiration()
  }

/**
 * @swagger
 * /events/projects:
 *   get:
 *     summary: Recevoir les changements des projets accessibles à l’utilisateur
 *     tags: [Projets]
 *     security:
 *       - bearerAuth: []
 *     description: Flux SSE authentifié. Les événements ready, project-changed et session-expired ne transportent aucun contenu métier. project-changed contient projectId et actorId. Une reconnexion nécessite de relire les données, aucun historique d’événements n’est conservé.
 *     responses:
 *       200:
 *         description: Flux actif, avec signaux de maintien de connexion sans lecture en base
 *         content:
 *           text/event-stream:
 *             schema:
 *               type: string
 *       401:
 *         description: Session absente, invalide ou expirée
 */
export const streamProjectEvents = createProjectEventsController()
