import { AuthenticatedUser } from '../../src/types/authenticated-user'

export const VALID_OBJECT_ID = '6af72ffda2b8218b492177fd'

export const createAuthenticatedUser = (overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser => ({
  id: VALID_OBJECT_ID,
  email: 'alice@example.com',
  name: 'Alice',
  ...overrides
})

export const createUserDocument = () => ({
  ...createAuthenticatedUser(),
  name: 'Alice',
  password: 'test-password-hash',
  createdAt: new Date('2026-11-13T12:00:00Z'),
  updatedAt: new Date('2026-11-13T12:00:00Z')
})

export const createPublicUser = () => {
  const { id, email, name, createdAt } = createUserDocument()
  return { id, email, name, createdAt }
}
