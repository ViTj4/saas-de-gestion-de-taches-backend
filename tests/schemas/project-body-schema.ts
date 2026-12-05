import { CreateProjectRequest } from '../../src/types'

export const createProjectBody = (overrides: Partial<CreateProjectRequest> = {}): CreateProjectRequest => ({
  name: 'Project',
  description: 'Test project',
  contributors: [],
  ...overrides
})
