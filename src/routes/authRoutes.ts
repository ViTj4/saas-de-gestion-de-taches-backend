import { Router } from 'express'
import {
  register, login, getProfile, updateProfile, updatePassword
} from '../controllers/authController'
import { authenticateToken } from '../middleware/auth'
import { validateRequest }   from '../middleware/validate-request'
import {
  registerSchema, loginSchema, updateProfileSchema, updatePasswordSchema
} from '../validators/auth-schemas'

const router = Router()

router.post(
  '/register',
  validateRequest({ body: registerSchema }, 'Données d’inscription invalides'),
  register
)
router.post(
  '/login',
  validateRequest({ body: loginSchema }, 'Données de connexion invalides'),
  login
)
router.get('/profile', authenticateToken, getProfile)
router.put(
  '/profile',
  authenticateToken,
  validateRequest({ body: updateProfileSchema }, 'Données de mise à jour invalides'),
  updateProfile
)
router.put(
  '/password',
  authenticateToken,
  validateRequest({ body: updatePasswordSchema }, 'Données de mise à jour invalides'),
  updatePassword
)

export default router
