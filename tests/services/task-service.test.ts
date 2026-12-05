import { createServiceContext } from '../helpers/service-context'
import { PROJECT_ID, TASK_ID, MEMBER_ID } from '../schemas/domain-documents'
import { describe, it, expect } from '@jest/globals'
import { createTaskService } from '../../src/services/task-service'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { createTestService } from '../helpers/service-mocks'

describe('services/task-service', () => {
  const CURRENT_USER = createAuthenticatedUser()

  it('task creation refuses assignees outside the project before inserting the task', async () => {
    const service = createTestService(createTaskService, {
      database   : { project: { findUnique: async () => ({ id: 'project-id' }) } },
      permissions: { hasProjectAccess: async () => true, canCreateTasks: async () => true },
      assignments: { validateProjectMembers: async () => false }
    })
    await expect(service.createTask(CURRENT_USER, 'project-id', {
      title: 'Task', assigneeIds: ['outsider-id']
    })).rejects.toMatchObject({ code: BUSINESS_ERROR_CODES.INVALID_ASSIGNEES })
  })

  it('task access is denied without database calls for project outsiders', async () => {
    const service = createTestService(createTaskService, { database: {}, permissions: { hasProjectAccess: async () => false } })
    await expect(service.getTask(CURRENT_USER, 'project-id', 'task-id')).rejects.toMatchObject({
      code: BUSINESS_ERROR_CODES.FORBIDDEN
    })
  })
})

describe('services/task-service complete workflows', () => {
  const user = createAuthenticatedUser()
  const setup = () => {
    const context = createServiceContext()
    return { context, service: createTestService(createTaskService, context) }
  }

  it.each([undefined, [], [MEMBER_ID]])('creates tasks with assignees %p', async assigneeIds => {
    const { context, service } = setup()
    const result = await service.createTask(user, PROJECT_ID, { title: ' Task ', assigneeIds })
    expect(context.database.task.create).toHaveBeenCalledWith({ data: {
      title: 'Task', description: null, priority: 'MEDIUM', dueDate: null, projectId: PROJECT_ID, creatorId: user.id
    } })
    expect(result.task).toMatchObject({ id: TASK_ID, assignees: expect.any(Array), comments: expect.any(Array) })
    if (assigneeIds?.length) expect(context.assignments.updateTaskAssignments).toHaveBeenCalledWith(TASK_ID, assigneeIds)
    else expect(context.assignments.updateTaskAssignments).not.toHaveBeenCalled()
  })

  it('preserves supplied task details and parses the deadline', async () => {
    const { context, service } = setup()
    await service.createTask(user, PROJECT_ID, { title: 'Task', description: ' Details ', priority: 'HIGH', dueDate: '2026-12-31T12:00:00Z' })
    expect(context.database.task.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      description: 'Details', priority: 'HIGH', dueDate: new Date('2026-12-31T12:00:00Z')
    }) })
  })

  it.each(['access', 'project', 'permission', 'reload'])('reports create failure at %s', async reason => {
    const { context, service } = setup()
    if (reason === 'access') context.permissions.hasProjectAccess.mockResolvedValue(false)
    if (reason === 'project') context.database.project.findUnique.mockResolvedValue(null)
    if (reason === 'permission') context.permissions.canCreateTasks.mockResolvedValue(false)
    if (reason === 'reload') context.database.task.findUnique.mockResolvedValue(null)
    const errorCodes: Record<string, string> = { project: 'PROJECT_NOT_FOUND', reload: 'TASK_NOT_FOUND' }
    const code = errorCodes[reason] || 'FORBIDDEN'
    await expect(service.createTask(user, PROJECT_ID, { title: 'Task' })).rejects.toMatchObject({ code })
    if (reason !== 'reload') expect(context.database.task.create).not.toHaveBeenCalled()
  })

  it('lists hydrated tasks and loads a single task in its project', async () => {
    const { context, service } = setup()
    const list = await service.getTasks(user, PROJECT_ID)
    expect(list.tasks[0]).toMatchObject({ id: TASK_ID, assignees: expect.any(Array), comments: expect.any(Array) })
    await expect(service.getTask(user, PROJECT_ID, TASK_ID)).resolves.toHaveProperty('task.id', TASK_ID)
    expect(context.database.task.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: TASK_ID, projectId: PROJECT_ID } }))
  })

  it('rejects list access and absent task lookups', async () => {
    const { context, service } = setup()
    context.permissions.hasProjectAccess.mockResolvedValueOnce(false)
    await expect(service.getTasks(user, PROJECT_ID)).rejects.toMatchObject({ code: 'FORBIDDEN' })
    context.database.task.findFirst.mockResolvedValue(null)
    await expect(service.getTask(user, PROJECT_ID, TASK_ID)).rejects.toMatchObject({ code: 'TASK_NOT_FOUND' })
  })

  it.each([
    [{}, {}],
    [{ title: ' New ', description: ' Details ', status: 'DONE', priority: 'LOW', dueDate: '2026-12-31T12:00:00Z' },
      { title: 'New', description: 'Details', status: 'DONE', priority: 'LOW', dueDate: new Date('2026-12-31T12:00:00Z') }],
    [{ description: '', dueDate: '' }, { description: null, dueDate: null }]
  ] as const)('updates only supplied task fields: %p', async (data, expected) => {
    const { context, service } = setup()
    await service.updateTask(user, PROJECT_ID, TASK_ID, data)
    expect(context.database.task.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: TASK_ID }, data: expected }))
    expect(context.assignments.updateTaskAssignments).not.toHaveBeenCalled()
  })

  it.each([{ assigneeIds: [] }, { assigneeIds: [MEMBER_ID] }])('replaces assignments with %p', async ({ assigneeIds }) => {
    const { context, service } = setup()
    await service.updateTask(user, PROJECT_ID, TASK_ID, { assigneeIds })
    expect(context.assignments.updateTaskAssignments).toHaveBeenCalledWith(TASK_ID, assigneeIds)
  })

  it.each(['access', 'permission', 'missing', 'assignee'])('rejects an update with invalid %s', async reason => {
    const { context, service } = setup()
    if (reason === 'access') context.permissions.hasProjectAccess.mockResolvedValue(false)
    if (reason === 'permission') context.permissions.canModifyTasks.mockResolvedValue(false)
    if (reason === 'missing') context.database.task.findFirst.mockResolvedValue(null)
    if (reason === 'assignee') context.assignments.validateProjectMembers.mockResolvedValue(false)
    const errorCodes: Record<string, string> = { missing: 'TASK_NOT_FOUND', assignee: 'INVALID_ASSIGNEES' }
    const code = errorCodes[reason] || 'FORBIDDEN'
    await expect(service.updateTask(user, PROJECT_ID, TASK_ID, { assigneeIds: [MEMBER_ID] })).rejects.toMatchObject({ code })
    expect(context.database.task.update).not.toHaveBeenCalled()
  })

  it('allows contributors to delete a task without granting them edit permissions', async () => {
    const { context, service } = setup()
    context.permissions.canModifyTasks.mockResolvedValue(false)
    await service.deleteTask(user, PROJECT_ID, TASK_ID)
    expect(context.database.task.delete).toHaveBeenCalledWith({ where: { id: TASK_ID } })
    expect(context.permissions.canModifyTasks).not.toHaveBeenCalled()
  })

  it.each(['access', 'missing'])('does not delete a task with invalid %s', async reason => {
    const { context, service } = setup()
    if (reason === 'access') context.permissions.hasProjectAccess.mockResolvedValue(false)
    if (reason === 'missing') context.database.task.findFirst.mockResolvedValue(null)
    await expect(service.deleteTask(user, PROJECT_ID, TASK_ID)).rejects.toMatchObject({ code: reason === 'missing' ? 'TASK_NOT_FOUND' : 'FORBIDDEN' })
    expect(context.database.task.delete).not.toHaveBeenCalled()
  })
})
