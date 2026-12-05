import { createServiceContext } from '../helpers/service-context'
import { PROJECT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { describe, it, expect } from '@jest/globals'
import { createProjectService } from '../../src/services/project-service'
import { BUSINESS_ERROR_CODES } from '../../src/constants/business-error-codes'
import { createProjectBody } from '../schemas/project-body-schema'
import { createAuthenticatedUser } from '../schemas/user-schema'
import { createTestService } from '../helpers/service-mocks'

describe('services/project-service', () => {
  const CURRENT_USER = createAuthenticatedUser()

  it('project deletion checks permissions before touching the database', async () => {
    const service = createTestService(createProjectService, {
      database: {}, permissions: { canDeleteProject: async () => false }
    })
    await expect(service.deleteProject(CURRENT_USER, 'project-id')).rejects.toMatchObject({
      code: BUSINESS_ERROR_CODES.FORBIDDEN
    })
  })

  it('project creation tolerates duplicate members but propagates unrelated database failures', async () => {
    for (const isDuplicate of [true, false]) {
      const databaseError = Object.assign(new Error('Database failure'), { code: isDuplicate ? 'P2002' : 'P1001' })
      const service       = createTestService(createProjectService, { database: {
        project      : { create: async () => ({ id: 'project-id' }), findUnique: async () => ({ id: 'project-id' }) },
        user         : { findMany: async () => [{ id: 'member-id', email: 'member@example.com' }] },
        projectMember: { create: async () => { throw databaseError } }
      } })
      const operation = service.createProject(CURRENT_USER, createProjectBody({ contributors: ['member@example.com'] }))
      if (isDuplicate) {
        expect(await operation).toStrictEqual({ project: { id: 'project-id' } })
      } else {
        await expect(operation).rejects.toBe(databaseError)
      }
    }
  })
})

describe('services/project-service complete workflows', () => {
  const user = createAuthenticatedUser()
  const setup = () => {
    const context = createServiceContext()
    return { context, service: createTestService(createProjectService, context) }
  }

  it.each([undefined, [], ['ALICE@example.com']])('creates projects with contributor list %p', async contributors => {
    const { context, service } = setup()
    const result = await service.createProject(user, { name: ' Project ', description: ' Details ', contributors })
    expect(result.project).toHaveProperty('id', PROJECT_ID)
    expect(context.database.project.create).toHaveBeenCalledWith(expect.objectContaining({
      data: { name: 'Project', description: 'Details', ownerId: user.id }
    }))
    if (contributors?.length) expect(context.database.projectMember.create).toHaveBeenCalledTimes(1)
    else expect(context.database.user.findMany).not.toHaveBeenCalled()
  })

  it('creates a project when none of the invited accounts exist', async () => {
    const { context, service } = setup()
    context.database.user.findMany.mockResolvedValue([])
    await service.createProject(user, { name: 'Project', contributors: ['missing@example.com'] })
    expect(context.database.projectMember.create).not.toHaveBeenCalled()
  })

  it('lists projects with user roles and scopes the lookup to owner or membership', async () => {
    const { context, service } = setup()
    const result = await service.getProjects(user)
    expect(result.projects[0]).toHaveProperty('userRole', 'ADMIN')
    expect(context.database.project.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] }
    }))
  })

  it('loads an authorized project with the current user role', async () => {
    const { service } = setup()
    await expect(service.getProject(user, PROJECT_ID)).resolves.toMatchObject({ project: { id: PROJECT_ID, userRole: 'ADMIN' } })
  })

  it.each(['denied', 'missing'])('rejects a project lookup that is %s', async reason => {
    const { context, service } = setup()
    if (reason === 'denied') context.permissions.hasProjectAccess.mockResolvedValue(false)
    else context.database.project.findUnique.mockResolvedValue(null)
    await expect(service.getProject(user, PROJECT_ID)).rejects.toMatchObject({ code: reason === 'denied' ? 'FORBIDDEN' : 'PROJECT_NOT_FOUND' })
  })

  it.each([
    [{}, {}], [{ name: ' New ', description: ' Details ' }, { name: 'New', description: 'Details' }],
    [{ description: '' }, { description: null }]
  ])('updates only provided project fields: %p', async (data, expected) => {
    const { context, service } = setup()
    await service.updateProject(user, PROJECT_ID, data)
    expect(context.database.project.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: PROJECT_ID }, data: expected }))
  })

  it('deletes an authorized project', async () => {
    const { context, service } = setup()
    await service.deleteProject(user, PROJECT_ID)
    expect(context.database.project.delete).toHaveBeenCalledWith({ where: { id: PROJECT_ID } })
  })

  it.each([undefined, 'ADMIN'] as const)('adds a contributor using role %s', async role => {
    const { context, service } = setup()
    await service.addContributor(user, PROJECT_ID, { email: 'ALICE@example.com', role })
    expect(context.database.projectMember.create).toHaveBeenCalledWith({ data: { userId: user.id, projectId: PROJECT_ID, role: role || 'CONTRIBUTOR' } })
  })

  it.each(['missing', 'already member'])('refuses a contributor who is %s', async reason => {
    const { context, service } = setup()
    if (reason === 'missing') context.database.user.findUnique.mockResolvedValue(null)
    else context.database.projectMember.findUnique.mockResolvedValue({ id: 'existing' })
    await expect(service.addContributor(user, PROJECT_ID, { email: user.email })).rejects.toMatchObject({ code: reason === 'missing' ? 'USER_NOT_FOUND' : 'USER_ALREADY_MEMBER' })
    expect(context.database.projectMember.create).not.toHaveBeenCalled()
  })

  it.each([true, false])('removes a contributor when current-user ownership is %s', async isOwner => {
    const { context, service } = setup()
    context.permissions.isProjectOwner.mockResolvedValue(isOwner)
    await service.removeContributor(user, PROJECT_ID, MEMBER_ID)
    expect(context.database.projectMember.deleteMany).toHaveBeenCalledWith({ where: { projectId: PROJECT_ID, userId: MEMBER_ID } })
  })

  it('prevents an owner from removing themselves', async () => {
    const { context, service } = setup()
    await expect(service.removeContributor(user, PROJECT_ID, user.id)).rejects.toMatchObject({ code: 'CANNOT_REMOVE_OWNER' })
    expect(context.database.projectMember.deleteMany).not.toHaveBeenCalled()
  })

  it.each(['update', 'add', 'remove'])('rejects unauthorized %s operations before writes', async operation => {
    const { context, service } = setup()
    context.permissions.canModifyProject.mockResolvedValue(false)
    const operations = {
      update: () => service.updateProject(user, PROJECT_ID, { name: 'New' }),
      add: () => service.addContributor(user, PROJECT_ID, { email: user.email }),
      remove: () => service.removeContributor(user, PROJECT_ID, MEMBER_ID)
    }
    const promise = operations[operation as keyof typeof operations]()
    await expect(promise).rejects.toMatchObject({ code: 'FORBIDDEN' })
    expect(context.database.project.update).not.toHaveBeenCalled()
    expect(context.database.projectMember.create).not.toHaveBeenCalled()
    expect(context.database.projectMember.deleteMany).not.toHaveBeenCalled()
  })

  it('normalizes a user search and limits its public-field results', async () => {
    const { context, service } = setup()
    const result = await service.searchUsers(' Alice ')
    expect(result.users).toHaveLength(1)
    expect(context.database.user.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { OR: [{ email: { contains: 'Alice', mode: 'insensitive' } }, { name: { contains: 'Alice', mode: 'insensitive' } }] },
      select: { id: true, email: true, name: true }, take: 21, skip: 0
    }))
    expect(result.hasMore).toBe(false)
  })

  it('browses public users without a search and reports another page without counting all users', async () => {
    const { context, service } = setup()
    context.database.user.findMany.mockResolvedValue(Array.from({ length: 21 }, (_, index) => ({ id: String(index) })))
    const result = await service.searchUsers('', 2)
    expect(result.users).toHaveLength(20)
    expect(result.hasMore).toBe(true)
    expect(context.database.user.findMany).toHaveBeenCalledWith({
      where: {}, select: { id: true, email: true, name: true }, take: 21, skip: 20,
      orderBy: [{ name: 'asc' }, { email: 'asc' }, { id: 'asc' }]
    })
  })
})
