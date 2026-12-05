import { jest } from '@jest/globals'
import { createPublicUser, createUserDocument } from '../schemas/user-schema'
import { createProjectDocument, createTaskDocument, createCommentDocument } from '../schemas/domain-documents'

export const createAsyncMock = (value: unknown) => (
  jest.fn<(...args: unknown[]) => Promise<unknown>>().mockResolvedValue(value)
)

export const createServiceContext = () => ({
  database: {
    user: {
      findUnique: createAsyncMock(createUserDocument()), findMany: createAsyncMock([createPublicUser()]),
      create: createAsyncMock(createPublicUser()), update: createAsyncMock(createUserDocument())
    },
    project: {
      findUnique: createAsyncMock(createProjectDocument()), findMany: createAsyncMock([createProjectDocument()]),
      create: createAsyncMock(createProjectDocument()), update: createAsyncMock(createProjectDocument()),
      delete: createAsyncMock(createProjectDocument()), count: createAsyncMock(1)
    },
    projectMember: {
      findUnique: createAsyncMock(null), create: createAsyncMock({ id: 'membership-id' }),
      deleteMany: createAsyncMock({ count: 1 })
    },
    task: {
      findUnique: createAsyncMock(createTaskDocument()), findFirst: createAsyncMock(createTaskDocument()),
      findMany: createAsyncMock([createTaskDocument()]), create: createAsyncMock(createTaskDocument()),
      update: createAsyncMock(createTaskDocument()), delete: createAsyncMock(createTaskDocument()),
      count: createAsyncMock(1), groupBy: createAsyncMock([{ status: 'TODO', _count: { status: 1 } }])
    },
    comment: {
      findFirst: createAsyncMock(createCommentDocument()), findMany: createAsyncMock([createCommentDocument()]),
      create: createAsyncMock(createCommentDocument()), update: createAsyncMock(createCommentDocument()),
      delete: createAsyncMock(createCommentDocument())
    }
  },
  permissions: {
    hasProjectAccess: createAsyncMock(true), canCreateTasks: createAsyncMock(true),
    canModifyTasks: createAsyncMock(true), canModifyProject: createAsyncMock(true),
    canDeleteProject: createAsyncMock(true), isProjectOwner: createAsyncMock(true),
    getUserProjectRole: createAsyncMock('ADMIN')
  },
  assignments: {
    validateProjectMembers: createAsyncMock(true), updateTaskAssignments: createAsyncMock(undefined),
    getTaskAssignments: createAsyncMock([{ id: 'assignment-id', user: createPublicUser() }])
  },
  commentQueries: { getTaskComments: createAsyncMock([createCommentDocument()]) },
  passwordHasher: { hash: createAsyncMock('hashed-password'), compare: createAsyncMock(true) },
  tokenGenerator: jest.fn<(id: string, email: string) => string>().mockReturnValue('test-token')
})
