import { describe, expect, it, jest } from '@jest/globals'
import prisma from '../../src/lib/prisma'
import { validateProjectMembers, updateTaskAssignments, getTaskAssignments } from '../../src/utils/taskAssignments'
import { createProjectDocument, PROJECT_ID, TASK_ID, MEMBER_ID } from '../schemas/domain-documents'
import { createAuthenticatedUser, createPublicUser } from '../schemas/user-schema'

describe('utils/taskAssignments', () => {
  const owner = createAuthenticatedUser()

  describe('validateProjectMembers', () => {
    it('accepts an empty list without accessing the database', async () => {
      const lookup = jest.spyOn(prisma.project, 'findUnique')
      await expect(validateProjectMembers(PROJECT_ID, [])).resolves.toBe(true)
      expect(lookup).not.toHaveBeenCalled()
    })

    it('rejects assignees when the project does not exist', async () => {
      jest.spyOn(prisma.project, 'findUnique').mockResolvedValue(null)
      await expect(validateProjectMembers(PROJECT_ID, [MEMBER_ID])).resolves.toBe(false)
    })

    it('accepts the owner without a project membership', async () => {
      jest.spyOn(prisma.project, 'findUnique').mockResolvedValue(createProjectDocument())
      const lookup = jest.spyOn(prisma.projectMember, 'findMany')
      await expect(validateProjectMembers(PROJECT_ID, [owner.id])).resolves.toBe(true)
      expect(lookup).not.toHaveBeenCalled()
    })

    it.each([true, false])('validates all non-owner memberships: found=%s', async found => {
      jest.spyOn(prisma.project, 'findUnique').mockResolvedValue(createProjectDocument())
      const lookup = jest.spyOn(prisma.projectMember, 'findMany').mockResolvedValue(found ? [{
        id: 'membership-id', userId: MEMBER_ID, projectId: PROJECT_ID, role: 'CONTRIBUTOR', joinedAt: new Date()
      }] : [])
      await expect(validateProjectMembers(PROJECT_ID, [owner.id, MEMBER_ID])).resolves.toBe(found)
      expect(lookup).toHaveBeenCalledWith({ where: { projectId: PROJECT_ID, userId: { in: [MEMBER_ID] } } })
    })
  })

  describe('updateTaskAssignments', () => {
    it.each([{ userIds: [] }, { userIds: [MEMBER_ID, owner.id] }])('replaces the assignment list: %p', async ({ userIds }) => {
      const remove = jest.spyOn(prisma.taskAssignee, 'deleteMany').mockResolvedValue({ count: 1 })
      const insert = jest.spyOn(prisma.taskAssignee, 'createMany').mockResolvedValue({ count: userIds.length })
      await updateTaskAssignments(TASK_ID, userIds)
      expect(remove).toHaveBeenCalledWith({ where: { taskId: TASK_ID } })
      if (userIds.length) expect(insert).toHaveBeenCalledWith({ data: userIds.map(userId => ({ taskId: TASK_ID, userId })) })
      else expect(insert).not.toHaveBeenCalled()
    })
  })

  describe('getTaskAssignments', () => {
    it('returns assignment dates and public user details', async () => {
      const user = createPublicUser()
      const assignedAt = new Date()
      const assignments = [{ id: 'assignment-id', taskId: TASK_ID, userId: user.id, assignedAt, user }]
      jest.spyOn(prisma.taskAssignee, 'findMany').mockResolvedValue(assignments)
      await expect(getTaskAssignments(TASK_ID)).resolves.toEqual([{ id: 'assignment-id', assignedAt, user }])
    })
  })
})
