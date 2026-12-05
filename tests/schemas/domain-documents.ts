import { createPublicUser, createAuthenticatedUser } from './user-schema'

export const PROJECT_ID = '6af72ffda2b8218b49217701'
export const TASK_ID = '6af72ffda2b8218b49217702'
export const COMMENT_ID = '6af72ffda2b8218b49217703'
export const MEMBER_ID = '6af72ffda2b8218b49217704'

export const createProjectDocument = () => ({
  id: PROJECT_ID, name: 'Project', description: 'Project description',
  ownerId: createAuthenticatedUser().id,
  owner: createPublicUser(), members: [], tasks: [], _count: { tasks: 0 }, userRole: 'ADMIN',
  createdAt: new Date('2026-11-13T12:00:00Z'), updatedAt: new Date('2026-11-13T12:00:00Z')
})

export const createTaskDocument = () => ({
  id: TASK_ID, title: 'Task', description: 'Task description',
  status: 'TODO', priority: 'MEDIUM', dueDate: null,
  projectId: PROJECT_ID, creatorId: createAuthenticatedUser().id,
  creator: createPublicUser(), project: { id: PROJECT_ID, name: 'Project', description: 'Project description' },
  assignees: [], comments: [],
  createdAt: new Date('2026-11-13T12:00:00Z'), updatedAt: new Date('2026-11-13T12:00:00Z')
})

export const createCommentDocument = () => ({
  id: COMMENT_ID, content: 'Comment', taskId: TASK_ID,
  authorId: createAuthenticatedUser().id,
  author: createPublicUser(), task: { id: TASK_ID, title: 'Task' },
  createdAt: new Date('2026-11-13T12:00:00Z'), updatedAt: new Date('2026-11-13T12:00:00Z')
})
