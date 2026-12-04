import { Prisma }                                                            from '@prisma/client'
import prisma                                                                from '../lib/prisma'
import { AuthenticatedUser }                                                 from '../types/authenticated-user'
import { CreateProjectRequest, UpdateProjectRequest, AddContributorRequest } from '../types'
import * as defaultPermissions                                               from '../utils/permissions'
import { isUniqueConstraintError }                                           from '../utils/database-errors'
import { createBusinessError }                                               from '../utils/business-error'
import { BUSINESS_ERROR_CODES }                                              from '../constants/business-error-codes'

export const createProjectService = ({
database    = prisma,
permissions = defaultPermissions
}           = {}) => {
  const createProject = async (currentUser: AuthenticatedUser, data: CreateProjectRequest) => {
    const { name, description, contributors }: CreateProjectRequest = data
    const project                                                   = await database.project.create({
      data: {
        name       : name.trim(),
        description: description?.trim() || null,
        ownerId    : currentUser.id,
      },
      include: {
        owner: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id   : true,
                email: true,
                name : true,
              },
            },
          },
        },
      },
    })
    if (contributors && contributors.length > 0) {
      const contributorUsers = await database.user.findMany({
        where: {
          email: {
            in: contributors.map((email) => email.toLowerCase()),
          },
        },
        select: {
          id   : true,
          email: true,
        },
      })
      if (contributorUsers.length > 0) {
        for (const user of contributorUsers) {
          try {
            await database.projectMember.create({
              data: {
                userId   : user.id,
                projectId: project.id,
                role     : 'CONTRIBUTOR',
              },
            })
          } catch (error) {
            if (!isUniqueConstraintError(error)) {
              throw error
            }
          }
        }
      }
    }
    const projectWithMembers = await database.project.findUnique({
      where  : { id: project.id },
      include: {
        owner: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id   : true,
                email: true,
                name : true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    })
    return { project: projectWithMembers }
  }

  const getProjects = async (currentUser: AuthenticatedUser) => {
    const projects = await database.project.findMany({
      where: {
        OR: [
          { ownerId: currentUser.id },
          {
            members: {
              some: {
                userId: currentUser.id,
              },
            },
          },
        ],
      },
      include: {
        owner: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id   : true,
                email: true,
                name : true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    })
    const projectsWithRoles = await Promise.all(projects.map(async (project) => {
      const role = await permissions.getUserProjectRole(currentUser.id, project.id)
      return {
        ...project,
        userRole: role,
      }
    }))
    return {
      projects: projectsWithRoles,
    }
  }

  const getProject = async (currentUser: AuthenticatedUser, projectId: string) => {
    const id        = projectId
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, id)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const project = await database.project.findUnique({
      where  : { id },
      include: {
        owner: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id   : true,
                email: true,
                name : true,
              },
            },
          },
        },
        tasks: {
          include: {
            creator: {
              select: {
                id   : true,
                email: true,
                name : true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    })
    if (!project) {
      throw createBusinessError(BUSINESS_ERROR_CODES.PROJECT_NOT_FOUND, 'Projet non trouvé')
    }
    const role = await permissions.getUserProjectRole(currentUser.id, id)
    return {
      project: { ...project, userRole: role },
    }
  }

  const updateProject = async (currentUser: AuthenticatedUser, projectId: string, data: UpdateProjectRequest) => {
    const id                                          = projectId
    const { name, description }: UpdateProjectRequest = data
    const canModify                                   = await permissions.canModifyProject(currentUser.id, id)
    if (!canModify) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous n\'avez pas les permissions pour modifier ce projet')
    }
    const updateData: Prisma.ProjectUpdateInput = {}
    if (name !== undefined) {
      updateData.name = name.trim()
    }
    if (description !== undefined) {
      updateData.description = description?.trim() || null
    }
    const updatedProject = await database.project.update({
      where  : { id },
      data   : updateData,
      include: {
        owner: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        members: {
          include: {
            user: {
              select: {
                id   : true,
                email: true,
                name : true,
              },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
          },
        },
      },
    })
    return {
      project: updatedProject,
    }
  }

  const deleteProject = async (currentUser: AuthenticatedUser, projectId: string) => {
    const id        = projectId
    const canDelete = await permissions.canDeleteProject(currentUser.id, id)
    if (!canDelete) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous n\'avez pas les permissions pour supprimer ce projet')
    }
    await database.project.delete({
      where: { id },
    })
    return
  }

  const addContributor = async (currentUser: AuthenticatedUser, projectId: string, data: AddContributorRequest) => {
    const id                                                     = projectId
    const { email, role = 'CONTRIBUTOR' }: AddContributorRequest = data
    const canModify                                              = await permissions.canModifyProject(currentUser.id, id)
    if (!canModify) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous n\'avez pas les permissions pour modifier ce projet')
    }
    const user = await database.user.findUnique({
      where: { email: email.toLowerCase() },
    })
    if (!user) {
      throw createBusinessError(BUSINESS_ERROR_CODES.USER_NOT_FOUND, 'Utilisateur non trouvé')
    }
    const existingMember = await database.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId   : user.id,
          projectId: id,
        },
      },
    })
    if (existingMember) {
      throw createBusinessError(BUSINESS_ERROR_CODES.USER_ALREADY_MEMBER, 'L\'utilisateur est déjà membre de ce projet')
    }
    await database.projectMember.create({
      data: {
        userId   : user.id,
        projectId: id,
        role     : role as 'ADMIN' | 'CONTRIBUTOR',
      },
    })
    return
  }

  const removeContributor = async (currentUser: AuthenticatedUser, projectId: string, contributorId: string) => {
    const id        = projectId
    const userId    = contributorId
    const canModify = await permissions.canModifyProject(currentUser.id, id)
    if (!canModify) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous n\'avez pas les permissions pour modifier ce projet')
    }
    const isOwner = await permissions.isProjectOwner(currentUser.id, id)
    if (isOwner && currentUser.id === userId) {
      throw createBusinessError(BUSINESS_ERROR_CODES.CANNOT_REMOVE_OWNER, 'Le propriétaire du projet ne peut pas se retirer')
    }
    await database.projectMember.deleteMany({
      where: {
        userId,
        projectId: id,
      },
    })
    return
  }

  const searchUsers = async (query: string, page = 1) => {
    const searchQuery = query.trim()
    const pageSize = 20
    const users       = await database.user.findMany({
      where: searchQuery ? {
        OR: [
          {
            email: {
              contains: searchQuery,
              mode: 'insensitive',
            },
          },
          {
            name: {
              contains: searchQuery,
              mode: 'insensitive',
            },
          },
        ],
      } : {},
      select: {
        id   : true,
        email: true,
        name : true,
      },
      take   : pageSize + 1,
      skip   : (page - 1) * pageSize,
      orderBy: [{ name: 'asc' }, { email: 'asc' }, { id: 'asc' }],
    })
    return { users: users.slice(0, pageSize), hasMore: users.length > pageSize }
  }

  return { createProject, getProjects, getProject, updateProject, deleteProject, addContributor, removeContributor, searchUsers }
}

export const projectService = createProjectService()
