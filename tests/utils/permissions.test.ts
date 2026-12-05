import { beforeEach, describe, expect, it, jest } from '@jest/globals'
import prisma from '../../src/lib/prisma'
import * as permissions from '../../src/utils/permissions'
import { createProjectDocument, PROJECT_ID, MEMBER_ID } from '../schemas/domain-documents'
import { createAuthenticatedUser } from '../schemas/user-schema'

describe('utils/permissions', () => {
  const user = createAuthenticatedUser()
  beforeEach(() => { jest.spyOn(console, 'error').mockImplementation(() => undefined) })

  it.each([
    permissions.hasProjectAccess, permissions.isProjectAdmin, permissions.isProjectOwner,
    permissions.canCreateTasks, permissions.canModifyTasks, permissions.canModifyProject, permissions.canDeleteProject
  ])('checks project access through the database: %p', async operation => {
    const lookup = jest.spyOn(prisma.project, 'findFirst').mockResolvedValue(createProjectDocument())
    await expect(operation(user.id, PROJECT_ID)).resolves.toBe(true)
    expect(lookup).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: PROJECT_ID }) }))
    lookup.mockResolvedValueOnce(null)
    await expect(operation(user.id, PROJECT_ID)).resolves.toBe(false)
  })

  it.each([permissions.hasProjectAccess, permissions.isProjectAdmin, permissions.isProjectOwner])(
    'denies access when its lookup fails: %p', async operation => {
      jest.spyOn(prisma.project, 'findFirst').mockRejectedValue(new Error('Database unavailable'))
      await expect(operation(user.id, PROJECT_ID)).resolves.toBe(false)
    }
  )

  it.each(['OWNER', 'ADMIN', 'CONTRIBUTOR', 'OUTSIDER'])('enforces the project role matrix for %s', async role => {
    jest.spyOn(prisma.project, 'findFirst').mockImplementation(args => {
      const conditions = args?.where?.OR || []
      const isAllowed = conditions.some(condition => {
        if (condition.ownerId === MEMBER_ID && role === 'OWNER') return true
        const membership = condition.members?.some
        return membership?.userId === MEMBER_ID
          && ['ADMIN', 'CONTRIBUTOR'].includes(role)
          && (!membership.role || membership.role === role)
      })
      // These callers only await the query; relation-aware Prisma methods are not used.
      return Promise.resolve(isAllowed ? createProjectDocument() : null) as unknown as ReturnType<typeof prisma.project.findFirst>
    })
    const isMember = role !== 'OUTSIDER'
    const isAdmin = role === 'OWNER' || role === 'ADMIN'
    await expect(permissions.hasProjectAccess(MEMBER_ID, PROJECT_ID)).resolves.toBe(isMember)
    await expect(permissions.canCreateTasks(MEMBER_ID, PROJECT_ID)).resolves.toBe(isMember)
    await expect(permissions.canModifyTasks(MEMBER_ID, PROJECT_ID)).resolves.toBe(isAdmin)
    await expect(permissions.canModifyProject(MEMBER_ID, PROJECT_ID)).resolves.toBe(isAdmin)
    await expect(permissions.canDeleteProject(MEMBER_ID, PROJECT_ID)).resolves.toBe(isAdmin)
  })

  describe('getUserProjectRole', () => {
    it('returns ADMIN for an owner without requiring a membership', async () => {
      jest.spyOn(prisma.project, 'findFirst').mockResolvedValue(createProjectDocument())
      const membership = jest.spyOn(prisma.projectMember, 'findFirst')
      await expect(permissions.getUserProjectRole(user.id, PROJECT_ID)).resolves.toBe('ADMIN')
      expect(membership).not.toHaveBeenCalled()
    })

    it.each(['ADMIN', 'CONTRIBUTOR', null])('returns membership role %s for non-owners', async role => {
      jest.spyOn(prisma.project, 'findFirst').mockResolvedValue(null)
      jest.spyOn(prisma.projectMember, 'findFirst').mockResolvedValue(role ? {
        id: 'membership-id', userId: MEMBER_ID, projectId: PROJECT_ID, role, joinedAt: new Date()
      } : null)
      await expect(permissions.getUserProjectRole(MEMBER_ID, PROJECT_ID)).resolves.toBe(role)
    })

    it('returns no role when a membership lookup fails', async () => {
      jest.spyOn(prisma.project, 'findFirst').mockResolvedValue(null)
      jest.spyOn(prisma.projectMember, 'findFirst').mockRejectedValue(new Error('Database unavailable'))
      await expect(permissions.getUserProjectRole(MEMBER_ID, PROJECT_ID)).resolves.toBeNull()
    })
  })
})
