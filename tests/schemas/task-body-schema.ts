import { CreateTaskRequest } from '../../src/types'
import { VALID_OBJECT_ID } from './user-schema'

export const createTaskBody = (overrides: Partial<CreateTaskRequest> = {}): CreateTaskRequest => ({
  title: 'Task',
  priority: 'HIGH',
  dueDate: '2026-12-31T12:00:00Z',
  assigneeIds: [VALID_OBJECT_ID],
  ...overrides
})
