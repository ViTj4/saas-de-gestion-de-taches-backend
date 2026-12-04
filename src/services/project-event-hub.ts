export type ProjectChange = { projectId: string; actorId: string }
type Listener = (change: ProjectChange) => void

/** Per-process transport only; payloads never contain project content or credentials. */
export const createProjectEventHub = () => {
  const listeners = new Map<string, Set<Listener>>()
  const subscribe = (userId: string, listener: Listener) => {
    const userListeners = listeners.get(userId) ?? new Set<Listener>()
    userListeners.add(listener)
    listeners.set(userId, userListeners)
    return () => {
      userListeners.delete(listener)
      if (!userListeners.size) listeners.delete(userId)
    }
  }
  const publish = (userIds: string[], change: ProjectChange) => {
    for (const userId of new Set(userIds)) {
      for (const listener of listeners.get(userId) ?? []) listener(change)
    }
  }
  return { subscribe, publish }
}

export const projectEventHub = createProjectEventHub()
