import { Prisma }                                                                     from '@prisma/client'
import prisma                                                                         from '../lib/prisma'
import { AuthenticatedUser }                                                          from '../types/authenticated-user'
import { RegisterRequest, LoginRequest, UpdateProfileRequest, UpdatePasswordRequest } from '../types'
import bcrypt                                                                         from 'bcryptjs'
import { generateToken }                                                              from '../utils/jwt'
import { createBusinessError }                                                        from '../utils/business-error'
import { BUSINESS_ERROR_CODES }                                                       from '../constants/business-error-codes'

export const createAuthService = ({
database       = prisma,
passwordHasher = bcrypt,
tokenGenerator = generateToken
}              = {}) => {
  const register = async (data: RegisterRequest) => {
    const { email, password, name }: RegisterRequest = data
    const existingUser                               = await database.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    if (existingUser) {
      throw createBusinessError(BUSINESS_ERROR_CODES.EMAIL_ALREADY_EXISTS, 'Un utilisateur avec cet email existe déjà')
    }
    const saltRounds     = 12
    const hashedPassword = await passwordHasher.hash(password, saltRounds)
    const newUser        = await database.user.create({
      data: {
        email   : email.toLowerCase(),
        password: hashedPassword,
        name    : name?.trim() || null,
      },
      select: {
        id       : true,
        email    : true,
        name     : true,
        createdAt: true,
      },
    })
    const token = tokenGenerator(newUser.id, newUser.email)
    return {
      user: newUser,
      token,
    }
  }

  const login = async (data: LoginRequest) => {
    const { email, password }: LoginRequest = data
    const user                              = await database.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    if (!user) {
      throw createBusinessError(BUSINESS_ERROR_CODES.INVALID_CREDENTIALS, 'Email ou mot de passe incorrect')
    }
    const isPasswordValid = await passwordHasher.compare(password, user.password)
    if (!isPasswordValid) {
      throw createBusinessError(BUSINESS_ERROR_CODES.INVALID_CREDENTIALS, 'Email ou mot de passe incorrect')
    }
    const token    = tokenGenerator(user.id, user.email)
    const userData = {
      id       : user.id,
      email    : user.email,
      name     : user.name,
      createdAt: user.createdAt,
    }
    return {
      user: userData,
      token,
    }
  }

  const getProfile = async (currentUser: AuthenticatedUser | undefined) => {
    const user = currentUser
    if (!user) {
      throw createBusinessError(BUSINESS_ERROR_CODES.USER_NOT_FOUND, 'Utilisateur non trouvé')
    }
    return { user }
  }

  const updateProfile = async (currentUser: AuthenticatedUser, data: UpdateProfileRequest) => {
    const { name, email }: UpdateProfileRequest = data
    if (email && email.toLowerCase() !== currentUser.email.toLowerCase()) {
      const existingUser = await database.user.findUnique({
        where: { email: email.toLowerCase() },
      })
      if (existingUser) {
        throw createBusinessError(BUSINESS_ERROR_CODES.EMAIL_ALREADY_EXISTS, 'Un utilisateur avec cet email existe déjà')
      }
    }
    const updateData: Prisma.UserUpdateInput = {}
    if (name !== undefined) {
      updateData.name = name.trim() || null
    }
    if (email !== undefined) {
      updateData.email = email.toLowerCase()
    }
    const updatedUser = await database.user.update({
      where : { id: currentUser.id },
      data  : updateData,
      select: {
        id       : true,
        email    : true,
        name     : true,
        createdAt: true,
        updatedAt: true,
      },
    })
    return { user: updatedUser }
  }

  const updatePassword = async (currentUser: AuthenticatedUser, data: UpdatePasswordRequest) => {
    const { currentPassword, newPassword }: UpdatePasswordRequest = data
    const user                                                    = await database.user.findUnique({
      where: { id: currentUser.id },
    })
    if (!user) {
      throw createBusinessError(BUSINESS_ERROR_CODES.USER_NOT_FOUND, 'Utilisateur non trouvé')
    }
    const isCurrentPasswordValid = await passwordHasher.compare(currentPassword, user.password)
    if (!isCurrentPasswordValid) {
      throw createBusinessError(BUSINESS_ERROR_CODES.INVALID_CURRENT_PASSWORD, 'Mot de passe actuel incorrect')
    }
    const saltRounds        = 12
    const hashedNewPassword = await passwordHasher.hash(newPassword, saltRounds)
    await database.user.update({
      where: { id: currentUser.id },
      data : { password: hashedNewPassword },
    })
    return
  }

  return { register, login, getProfile, updateProfile, updatePassword }
}

export const authService = createAuthService()
