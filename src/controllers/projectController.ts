import { Request, Response }                         from 'express'
import { projectService }                            from '../services/project-service'
import { sendSuccess }                               from '../utils/response'
import { getAuthenticatedUser, sendControllerError } from '../utils/controller-errors'
import { HTTP_STATUS_CODES }                         from '../constants/http-status-codes'

  /**
 * @swagger
 * /projects:
 *   post:
 *     summary: Créer un nouveau projet
 *     tags: [Projets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Nom du projet
 *                 example: "Mon Projet"
 *               description:
 *                 type: string
 *                 description: Description du projet
 *                 example: "Description du projet"
 *               contributors:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: email
 *                 description: Liste des emails des contributeurs
 *                 example: ["user1@example.com", "user2@example.com"]
 *     responses:
 *       201:
 *         description: Projet créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Project'
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const createProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await projectService.createProject(getAuthenticatedUser(req), req.body)
    sendSuccess(res, 'Projet créé avec succès', result, HTTP_STATUS_CODES.CREATED)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la création du projet')
  }
}

  /**
 * @swagger
 * /projects:
 *   get:
 *     summary: Récupérer tous les projets de l'utilisateur connecté
 *     tags: [Projets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des projets récupérée avec succès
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
 *                             $ref: '#/components/schemas/Project'
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getProjects = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await projectService.getProjects(getAuthenticatedUser(req))
    sendSuccess(res, 'Projets récupérés avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération des projets')
  }
}

  /**
 * Récupérer un projet spécifique
 * GET /projects/: id
 */
export const getProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await projectService.getProject(getAuthenticatedUser(req), req.params.id)
    sendSuccess(res, 'Projet récupéré avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération du projet')
  }
}

  /**
 * Mettre à jour un projet
 * PUT /projects/: id
 */
export const updateProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await projectService.updateProject(getAuthenticatedUser(req), req.params.id, req.body)
    sendSuccess(res, 'Projet mis à jour avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la mise à jour du projet')
  }
}

  /**
 * Supprimer un projet
 * DELETE /projects/: id
 */
export const deleteProject = async (req: Request, res: Response): Promise<void> => {
  try {
    await projectService.deleteProject(getAuthenticatedUser(req), req.params.id)
    sendSuccess(res, 'Projet supprimé avec succès')
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la suppression du projet')
  }
}

  /**
 * Ajouter un contributeur à un projet
 * POST /projects/: id/contributors
 */
export const addContributor = async (req: Request, res: Response): Promise<void> => {
  try {
    await projectService.addContributor(getAuthenticatedUser(req), req.params.id, req.body)
    sendSuccess(res, 'Contributeur ajouté avec succès')
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de l\'ajout du contributeur')
  }
}

  /**
 * Retirer un contributeur d'un projet
 * DELETE /projects/: id/contributors/: userId
 */
export const removeContributor = async (req: Request, res: Response): Promise<void> => {
  try {
    await projectService.removeContributor(getAuthenticatedUser(req), req.params.id, req.params.userId)
    sendSuccess(res, 'Contributeur retiré avec succès')
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors du retrait du contributeur')
  }
}

  /**
 * @swagger
 * /users/search:
 *   get:
 *     summary: Parcourir ou rechercher les utilisateurs par pages de 20
 *     tags: [Utilisateurs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: query
 *         required: false
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: Terme de recherche (nom ou email)
 *         example: "alice"
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10000
 *           default: 1
 *     responses:
 *       200:
 *         description: Utilisateurs trouvés avec succès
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
 *                         users:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/User'
 *                         hasMore:
 *                           type: boolean
 *                           description: Une page suivante peut être demandée
 *       400:
 *         description: Paramètre de recherche invalide
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const searchUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    getAuthenticatedUser(req)
    const result = await projectService.searchUsers(req.query.query as string, Number(req.query.page ?? 1))
    sendSuccess(res, 'Utilisateurs trouvés', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la recherche d\'utilisateurs')
  }
}
