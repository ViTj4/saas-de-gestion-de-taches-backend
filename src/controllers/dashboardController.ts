import { Request, Response }                         from 'express'
import { dashboardService }                          from '../services/dashboard-service'
import { sendSuccess }                               from '../utils/response'
import { getAuthenticatedUser, sendControllerError } from '../utils/controller-errors'

  /**
 * @swagger
 * /dashboard/assigned-tasks:
 *   get:
 *     summary: Récupérer les tâches assignées à l'utilisateur connecté
 *     tags: [Tableau de Bord]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tâches assignées récupérées avec succès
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
 */
export const getAssignedTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await dashboardService.getAssignedTasks(getAuthenticatedUser(req))
    sendSuccess(res, 'Tâches assignées récupérées', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération des tâches assignées')
  }
}

  /**
 * @swagger
 * /dashboard/projects-with-tasks:
 *   get:
 *     summary: Récupérer les projets dans lesquels l'utilisateur a des tâches assignées
 *     tags: [Tableau de Bord]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Projets avec tâches récupérés avec succès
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
 *                         projects:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Project'
 *                               - type: object
 *                                 properties:
 *                                   tasks:
 *                                     type: array
 *                                     items:
 *                                       $ref: '#/components/schemas/Task'
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getProjectsWithTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await dashboardService.getProjectsWithTasks(getAuthenticatedUser(req))
    sendSuccess(res, 'Projets avec tâches récupérés', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération des projets avec tâches')
  }
}

  /**
 * Récupérer les statistiques du tableau de bord
 * GET /dashboard/stats
 */
export const getDashboardStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await dashboardService.getDashboardStats(getAuthenticatedUser(req))
    sendSuccess(res, 'Statistiques du tableau de bord récupérées', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération des statistiques')
  }
}
