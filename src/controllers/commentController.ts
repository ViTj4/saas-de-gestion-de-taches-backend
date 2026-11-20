import { Request, Response }                         from 'express'
import { commentService }                            from '../services/comment-service'
import { sendSuccess }                               from '../utils/response'
import { getAuthenticatedUser, sendControllerError } from '../utils/controller-errors'
import { HTTP_STATUS_CODES }                         from '../constants/http-status-codes'

  /**
 * Créer un nouveau commentaire sur une tâche
 * POST /projects/: id/tasks/: taskId/comments
 */
export const createComment = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await commentService.createComment(getAuthenticatedUser(req), req.params.id, req.params.taskId, req.body)
    sendSuccess(res, 'Commentaire créé avec succès', result, HTTP_STATUS_CODES.CREATED)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la création du commentaire')
  }
}

  /**
 * Récupérer tous les commentaires d'une tâche
 * GET /projects/: id/tasks/: taskId/comments
 */
export const getComments = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await commentService.getComments(getAuthenticatedUser(req), req.params.id, req.params.taskId)
    sendSuccess(res, 'Commentaires récupérés avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération des commentaires')
  }
}

  /**
 * Récupérer un commentaire spécifique
 * GET /projects/: id/tasks/: taskId/comments/: commentId
 */
export const getComment = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await commentService.getComment(getAuthenticatedUser(req), req.params.id, req.params.taskId, req.params.commentId)
    sendSuccess(res, 'Commentaire récupéré avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération du commentaire')
  }
}

  /**
 * Mettre à jour un commentaire
 * PUT /projects/: id/tasks/: taskId/comments/: commentId
 */
export const updateComment = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await commentService.updateComment(getAuthenticatedUser(req), req.params.id, req.params.taskId, req.params.commentId, req.body)
    sendSuccess(res, 'Commentaire mis à jour avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la mise à jour du commentaire')
  }
}

  /**
 * Supprimer un commentaire
 * DELETE /projects/: id/tasks/: taskId/comments/: commentId
 */
export const deleteComment = async (req: Request, res: Response): Promise<void> => {
  try {
    await commentService.deleteComment(getAuthenticatedUser(req), req.params.id, req.params.taskId, req.params.commentId)
    sendSuccess(res, 'Commentaire supprimé avec succès')
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la suppression du commentaire')
  }
}
