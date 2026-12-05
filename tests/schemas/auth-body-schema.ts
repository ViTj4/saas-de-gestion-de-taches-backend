import { LoginRequest, RegisterRequest, UpdatePasswordRequest } from '../../src/types'

export const createRegisterBody = (overrides: Partial<RegisterRequest> = {}): RegisterRequest => ({
  email: 'validation@example.com',
  password: 'P@ssword123',
  name: 'Alice Martin',
  ...overrides
})

export const createLoginBody = (overrides: Partial<LoginRequest> = {}): LoginRequest => ({
  email: 'alice@example.com',
  password: 'P@ssword123',
  ...overrides
})

export const createPasswordBody = (overrides: Partial<UpdatePasswordRequest> = {}): UpdatePasswordRequest => ({
  currentPassword: 'P@ssword123',
  newPassword: 'NewP@ssword123',
  ...overrides
})
