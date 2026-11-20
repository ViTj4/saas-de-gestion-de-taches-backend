import prisma                                         from '../lib/prisma'
import { AuthenticatedUser }                          from '../types/authenticated-user'
import { CreateCommentRequest, UpdateCommentRequest } from '../types'
import * as defaultPermissions                        from '../utils/permissions'
import { createBusinessError }                        from '../utils/business-error'
import { BUSINESS_ERROR_CODES }                       from '../constants/business-error-codes'

export const createCommentService = ({
database    = prisma,
permissions = defaultPermissions
}           = {}) => {
  const createComment = async (currentUser: AuthenticatedUser, projectId: string, taskId: string, data: CreateCommentRequest) => {
    const { content }: CreateCommentRequest = data
    const hasAccess                         = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const task = await database.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    })
    if (!task) {
      throw createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Tâche non trouvée')
    }
    const comment = await database.comment.create({
      data: {
        content: content.trim(),
        taskId,
        authorId: currentUser.id,
      },
      include: {
        author: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        task: {
          select: {
            id   : true,
            title: true,
          },
        },
      },
    })
    return { comment }
  }

  const getComments = async (currentUser: AuthenticatedUser, projectId: string, taskId: string) => {
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const task = await database.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
    })
    if (!task) {
      throw createBusinessError(BUSINESS_ERROR_CODES.TASK_NOT_FOUND, 'Tâche non trouvée')
    }
    const comments = await database.comment.findMany({
      where  : { taskId },
      include: {
        author: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        task: {
          select: {
            id   : true,
            title: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    })
    return { comments }
  }

  const getComment = async (currentUser: AuthenticatedUser, projectId: string, taskId: string, commentId: string) => {
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const comment = await database.comment.findFirst({
      where: {
        id: commentId,
        taskId,
        task: {
          projectId,
        },
      },
      include: {
        author: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        task: {
          select: {
            id   : true,
            title: true,
          },
        },
      },
    })
    if (!comment) {
      throw createBusinessError(BUSINESS_ERROR_CODES.COMMENT_NOT_FOUND, 'Commentaire non trouvé')
    }
    return { comment }
  }

  const updateComment = async (currentUser: AuthenticatedUser, projectId: string, taskId: string, commentId: string, data: UpdateCommentRequest) => {
    const { content }: UpdateCommentRequest = data
    const hasAccess                         = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const existingComment = await database.comment.findFirst({
      where: {
        id: commentId,
        taskId,
        task: {
          projectId,
        },
      },
    })
    if (!existingComment) {
      throw createBusinessError(BUSINESS_ERROR_CODES.COMMENT_NOT_FOUND, 'Commentaire non trouvé')
    }
    if (existingComment.authorId !== currentUser.id) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous ne pouvez modifier que vos propres commentaires')
    }
    const updatedComment = await database.comment.update({
      where: { id: commentId },
      data : {
        content: content.trim(),
      },
      include: {
        author: {
          select: {
            id   : true,
            email: true,
            name : true,
          },
        },
        task: {
          select: {
            id   : true,
            title: true,
          },
        },
      },
    })
    return {
      comment: updatedComment,
    }
  }

  const deleteComment = async (currentUser: AuthenticatedUser, projectId: string, taskId: string, commentId: string) => {
    const hasAccess = await permissions.hasProjectAccess(currentUser.id, projectId)
    if (!hasAccess) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Accès refusé au projet')
    }
    const existingComment = await database.comment.findFirst({
      where: {
        id: commentId,
        taskId,
        task: {
          projectId,
        },
      },
    })
    if (!existingComment) {
      throw createBusinessError(BUSINESS_ERROR_CODES.COMMENT_NOT_FOUND, 'Commentaire non trouvé')
    }
    const canModify = await permissions.canModifyTasks(currentUser.id, projectId)
    if (existingComment.authorId !== currentUser.id && !canModify) {
      throw createBusinessError(BUSINESS_ERROR_CODES.FORBIDDEN, 'Vous ne pouvez supprimer que vos propres commentaires')
    }
    await database.comment.delete({
      where: { id: commentId },
    })
    return
  }

  return { createComment, getComments, getComment, updateComment, deleteComment }
}

export const commentService = createCommentService()
