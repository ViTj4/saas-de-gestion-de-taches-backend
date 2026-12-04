import { Request, Response }                         from 'express'
import { taskService }                               from '../services/task-service'
import { sendSuccess }                               from '../utils/response'
import { getAuthenticatedUser, sendControllerError } from '../utils/controller-errors'
import { HTTP_STATUS_CODES }                         from '../constants/http-status-codes'

  /**
 * Créer une nouvelle tâche
 * POST /projects/: id/tasks
 */
export const createTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await taskService.createTask(getAuthenticatedUser(req), req.params.id, req.body)
    sendSuccess(res, 'Tâche créée avec succès', result, HTTP_STATUS_CODES.CREATED)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la création de la tâche')
  }
}

  /**
 * @swagger
 * /projects/{id}/tasks:
 *   get:
 *     summary: Récupérer toutes les tâches d'un projet
 *     description: Retourne la liste complète des tâches associées à un projet spécifique, incluant les détails du créateur, les assignations et les commentaires
 *     tags: [Projets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID du projet
 *         example: "clm123abc456"
 *     responses:
 *       200:
 *         description: Tâches récupérées avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         tasks:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Task'
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Accès refusé - L'utilisateur n'a pas accès à ce projet
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await taskService.getTasks(getAuthenticatedUser(req), req.params.id)
    sendSuccess(res, 'Tâches récupérées avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération des tâches')
  }
}

  /**
 * Récupérer une tâche spécifique
 * GET /projects/: id/tasks/: taskId
 */
export const getTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await taskService.getTask(getAuthenticatedUser(req), req.params.id, req.params.taskId)
    sendSuccess(res, 'Tâche récupérée avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération de la tâche')
  }
}

  /**
 * Mettre à jour une tâche
 * PUT /projects/: id/tasks/: taskId
 */
export const updateTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await taskService.updateTask(getAuthenticatedUser(req), req.params.id, req.params.taskId, req.body)
    sendSuccess(res, 'Tâche mise à jour avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la mise à jour de la tâche')
  }
}

  /**
 * Supprimer une tâche
 * DELETE /projects/: id/tasks/: taskId
 */
export const deleteTask = async (req: Request, res: Response): Promise<void> => {
  try {
    await taskService.deleteTask(getAuthenticatedUser(req), req.params.id, req.params.taskId)
    sendSuccess(res, 'Tâche supprimée avec succès')
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la suppression de la tâche')
  }
}
