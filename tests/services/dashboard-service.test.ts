import { createServiceContext } from '../helpers/service-context'
import { PROJECT_ID, TASK_ID } from '../schemas/domain-documents'
import { describe, it, expect } from '@jest/globals'
import { createDashboardService } from '../../src/services/dashboard-service'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { createTestService } from '../helpers/service-mocks'

describe('services/dashboard-service', () => {
  const CURRENT_USER = createAuthenticatedUser()

  it('dashboard services scope their queries to the current user and preserve statistics', async () => {
    const queries: unknown[] = []
    const service = createTestService(createDashboardService, { database: {
      task: {
        count  : async (query: unknown) => {
          queries.push(query)
          return 2
        },
        groupBy: async (query: unknown) => {
          queries.push(query)
          return [{ status: 'TODO', _count: { status: 2 } }]
        }
      },
      project: {
        count: async (query: unknown) => {
          queries.push(query)
          return 1
        }
      }
    } })
    const result = await service.getDashboardStats(CURRENT_USER)
    expect(result).toStrictEqual({
      stats: { tasks: { total: 2, urgent: 2, overdue: 2, byStatus: { TODO: 2 } }, projects: { total: 1 } }
    })
    queries.forEach(query => expect(JSON.stringify(query).includes(CURRENT_USER.id)).toBeTruthy())
  })
})

describe('services/dashboard-service listings', () => {
  it('returns assigned tasks and projects scoped to the current user', async () => {
    const user = createAuthenticatedUser()
    const context = createServiceContext()
    const service = createTestService(createDashboardService, context)
    await expect(service.getAssignedTasks(user)).resolves.toHaveProperty('tasks.0.id', TASK_ID)
    await expect(service.getProjectsWithTasks(user)).resolves.toHaveProperty('projects.0.id', PROJECT_ID)
    expect(context.database.task.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { assignees: { some: { userId: user.id } } } }))
    expect(context.database.project.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tasks: { some: { assignees: { some: { userId: user.id } } } } } }))
  })
})
