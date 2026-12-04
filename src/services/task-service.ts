import { Prisma }                               from '@prisma/client'
import prisma                                   from '../lib/prisma'
import { AuthenticatedUser }                    from '../types/authenticated-user'
import { CreateTaskRequest, UpdateTaskRequest } from '../types'
import * as defaultPermissions                  from '../utils/permissions'
import * as defaultAssignments                  from '../utils/taskAssignments'
import * as defaultComments                     from '../utils/taskComments'
import { createBusinessError }                  from '../utils/business-error'
import { BUSINESS_ERROR_CODES }                 from '../constants/business-error-codes'

export const createTaskService = ({
database       = prisma,
permissions    = defaultPermissions,
assignments    = defaultAssignments,
commentQueries = defaultComments
}              = {}) => {
  const createTask = async (currentUser: AuthenticatedUser, projectId: string, data: CreateTaskRequest) => {
    const { title, description, priority, dueDate, assigneeIds, }: CreateTaskRequest = data
    const hasAccess                                                                  = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const project = await database.project.findUnique({
      where: { id: projectId },
    })
    if (!project) {
      throw createBusinessError(BUSINESS_ERROR_CODES.PROJECT_NOT_FOUND, 'Projet non trouvé')
    }
    const canCreate = await permissions.canCreateTasks(currentUser.id, projectId)
    if (!canCreate) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous n\'avez pas les permissions pour créer des tâches dans ce projet')
    }
    if (assigneeIds && assigneeIds.length > 0) {
      const areValidMembers = await assignments.validateProjectMembers(projectId, assigneeIds)
      if (!areValidMembers) {
        throw createBusinessError(BUSINESS_ERROR_CODES.INVALID_ASSIGNEES, 'Certains utilisateurs assignés ne sont pas membres du projet')
      }
    }
    const taskData = {
      title      : title.trim(),
      description: description?.trim() || null,
      priority   : priority || 'MEDIUM',
      dueDate    : dueDate ? new Date(dueDate): null,
      projectId,
      creatorId: currentUser.id,
    }
    const task = await database.task.create({
      data: taskData,
    })
    if (assigneeIds && assigneeIds.length > 0) {
      await assignments.updateTaskAssignments(task.id, assigneeIds)
    }
    const taskWithRelations = await database.task.findUnique({
      where  : { id: task.id },
      include: {
        creator: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        project: {
          select: {
            id  : true,
            name: true,
          },
        },
      },
    })
    if (!taskWithRelations) {
      throw createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Erreur lors de la récupération de la tâche créée')
    }
    const assignees    = await assignments.getTaskAssignments(task.id)
    const comments     = await commentQueries.getTaskComments(task.id)
    const taskResponse = {
      ...taskWithRelations,
      assignees,
      comments,
    }
    return { task: taskResponse }
  }

  const getTasks = async (currentUser: AuthenticatedUser, projectId: string) => {
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const tasks = await database.task.findMany({
      where  : { projectId },
      include: {
        creator: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        project: {
          select: {
            id  : true,
            name: true,
          },
        },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    })
    const tasksWithAssignments = await Promise.all(tasks.map(async (task) => {
      const assignees = await assignments.getTaskAssignments(task.id)
      const comments  = await commentQueries.getTaskComments(task.id)
      return {
        ...task,
        assignees,
        comments,
      }
    }))
    return {
      tasks: tasksWithAssignments,
    }
  }

  const getTask = async (currentUser: AuthenticatedUser, projectId: string, taskId: string) => {
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const task = await database.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
      include: {
        creator: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        project: {
          select: {
            id  : true,
            name: true,
          },
        },
      },
    })
    if (!task) {
      throw createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Tâche non trouvée')
    }
    const assignees           = await assignments.getTaskAssignments(task.id)
    const comments            = await commentQueries.getTaskComments(task.id)
    const taskWithAssignments = {
      ...task,
      assignees,
      comments,
    }
    return {
      task: taskWithAssignments,
    }
  }

  const updateTask = async (currentUser: AuthenticatedUser, projectId: string, taskId: string, data: UpdateTaskRequest) => {
    const { title, description, status, priority, dueDate, assigneeIds, }: UpdateTaskRequest = data
    const hasAccess                                                                          = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const canModify = await permissions.canModifyTasks(currentUser.id, projectId)
    if (!canModify) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous n\'avez pas les permissions pour modifier des tâches dans ce projet')
    }
    const existingTask = await database.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    })
    if (!existingTask) {
      throw createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Tâche non trouvée')
    }
    if (assigneeIds && assigneeIds.length > 0) {
      const areValidMembers = await assignments.validateProjectMembers(projectId, assigneeIds)
      if (!areValidMembers) {
        throw createBusinessError(BUSINESS_ERROR_CODES.INVALID_ASSIGNEES, 'Certains utilisateurs assignés ne sont pas membres du projet')
      }
    }
    const updateData: Prisma.TaskUpdateInput = {}
    if (title !== undefined) {
      updateData.title = title.trim()
    }
    if (description !== undefined) {
      updateData.description = description?.trim() || null
    }
    if (status !== undefined) {
      updateData.status = status
    }
    if (priority !== undefined) {
      updateData.priority = priority
    }
    if (dueDate !== undefined) {
      updateData.dueDate = dueDate ? new Date(dueDate) : null
    }
    const updatedTask = await database.task.update({
      where  : { id: taskId },
      data   : updateData,
      include: {
        creator: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        project: {
          select: {
            id  : true,
            name: true,
          },
        },
      },
    })
    if (assigneeIds !== undefined) {
      await assignments.updateTaskAssignments(taskId, assigneeIds)
    }
    const assignees           = await assignments.getTaskAssignments(taskId)
    const comments            = await commentQueries.getTaskComments(taskId)
    const taskWithAssignments = {
      ...updatedTask,
      assignees,
      comments,
    }
    return {
      task: taskWithAssignments,
    }
  }

  const deleteTask = async (currentUser: AuthenticatedUser, projectId: string, taskId: string) => {
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    // Members may delete tasks even though editing them requires admin rights.
    const existingTask = await database.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    })
    if (!existingTask) {
      throw createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Tâche non trouvée')
    }
    await database.task.delete({
      where: { id: taskId },
    })
    return
  }

  return { createTask, getTasks, getTask, updateTask, deleteTask }
}

export const taskService = createTaskService()
