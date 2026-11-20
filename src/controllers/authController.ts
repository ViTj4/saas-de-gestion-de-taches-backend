import { Request, Response }                         from 'express'
import { authService }                               from '../services/auth-service'
import { sendSuccess }                               from '../utils/response'
import { getAuthenticatedUser, sendControllerError } from '../utils/controller-errors'
import { AuthRequest }                               from '../types'
import { HTTP_STATUS_CODES }                         from '../constants/http-status-codes'

  /**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Inscription d'un nouvel utilisateur
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email de l'utilisateur
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 minLength: 8
 *                 description: Mot de passe (minimum 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial parmi @$!%*?&)
 *                 example: "Password123!"
 *               name:
 *                 type: string
 *                 description: Nom de l'utilisateur
 *                 example: "John Doe"
 *     responses:
 *       201:
 *         description: Utilisateur créé avec succès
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
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *                         token:
 *                           type: string
 *                           description: Token JWT d'authentification
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       409:
 *         description: Email déjà utilisé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await authService.register(req.body)
    sendSuccess(res, 'Utilisateur créé avec succès', result, HTTP_STATUS_CODES.CREATED)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de l\'inscription')
  }
}

  /**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Connexion d'un utilisateur
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email de l'utilisateur
 *                 example: "user@example.com"
 *               password:
 *                 type: string
 *                 description: Mot de passe
 *                 example: "Password123!"
 *     responses:
 *       200:
 *         description: Connexion réussie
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
 *                         user:
 *                           $ref: '#/components/schemas/User'
 *                         token:
 *                           type: string
 *                           description: Token JWT d'authentification
 *       401:
 *         description: Identifiants invalides
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await authService.login(req.body)
    sendSuccess(res, 'Connexion réussie', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la connexion')
  }
}

  /**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Récupérer le profil de l'utilisateur connecté
 *     tags: [Authentification]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil utilisateur récupéré avec succès
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Success'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/User'
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await authService.getProfile((req as AuthRequest).user)
    sendSuccess(res, 'Profil récupéré avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la récupération du profil')
  }
}

  /**
 * Mettre à jour le profil de l'utilisateur connecté
 * PUT /auth/profile
 */
export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await authService.updateProfile(getAuthenticatedUser(req), req.body)
    sendSuccess(res, 'Profil mis à jour avec succès', result)
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la mise à jour du profil')
  }
}

  /**
 * Mettre à jour le mot de passe de l'utilisateur connecté
 * PUT /auth/password
 */
export const updatePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    await authService.updatePassword(getAuthenticatedUser(req), req.body)
    sendSuccess(res, 'Mot de passe mis à jour avec succès')
  } catch (error) {
    sendControllerError(res, error, 'Erreur lors de la mise à jour du mot de passe')
  }
}
