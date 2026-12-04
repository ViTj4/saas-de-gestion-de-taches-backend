import { Router } from 'express'
import { observeProjectChange } from '../middleware/project-change-notifications'
import {
  createProject, getProjects, getProject, updateProject, deleteProject,
  addContributor, removeContributor
} from '../controllers/projectController'
import {
  createTask, getTasks, getTask, updateTask, deleteTask
} from '../controllers/taskController'
import {
  createComment, getComments, getComment, updateComment, deleteComment
} from '../controllers/commentController'
import { authenticateToken } from '../middleware/auth'
import { validateRequest }   from '../middleware/validate-request'
import {
  createProjectSchema, updateProjectSchema, addContributorSchema
} from '../validators/project-schemas'
import { createTaskSchema, updateTaskSchema } from '../validators/task-schemas'
import { commentSchema }                      from '../validators/comment-schemas'
import {
  projectParamsSchema, taskParamsSchema, commentParamsSchema, contributorParamsSchema
} from '../validators/shared-schemas'

const router = Router()

router.post(
  '/',
  authenticateToken,
  validateRequest({ body: createProjectSchema }, 'Données de création de projet invalides'),
  observeProjectChange,
  createProject
)
router.get('/', authenticateToken, getProjects)
router.get('/:id', authenticateToken, validateRequest({ params: projectParamsSchema }), getProject)
router.put(
  '/:id',
  authenticateToken,
  validateRequest({ params: projectParamsSchema, body: updateProjectSchema }, 'Données de mise à jour de projet invalides'),
  observeProjectChange,
  updateProject
)
router.delete(
  '/:id',
  authenticateToken,
  validateRequest({ params: projectParamsSchema }),
  observeProjectChange,
  deleteProject
)

router.post(
  '/:id/contributors',
  authenticateToken,
  validateRequest({ params: projectParamsSchema, body: addContributorSchema }),
  observeProjectChange,
  addContributor
)
router.delete(
  '/:id/contributors/:userId',
  authenticateToken,
  validateRequest({ params: contributorParamsSchema }),
  observeProjectChange,
  removeContributor
)

router.post(
  '/:id/tasks',
  authenticateToken,
  validateRequest({ params: projectParamsSchema, body: createTaskSchema }, 'Données de création de tâche invalides'),
  observeProjectChange,
  createTask
)
router.get(
  '/:id/tasks',
  authenticateToken,
  validateRequest({ params: projectParamsSchema }),
  getTasks
)
router.get(
  '/:id/tasks/:taskId',
  authenticateToken,
  validateRequest({ params: taskParamsSchema }),
  getTask
)
router.put(
  '/:id/tasks/:taskId',
  authenticateToken,
  validateRequest({ params: taskParamsSchema, body: updateTaskSchema }, 'Données de mise à jour de tâche invalides'),
  observeProjectChange,
  updateTask
)
router.delete(
  '/:id/tasks/:taskId',
  authenticateToken,
  validateRequest({ params: taskParamsSchema }),
  observeProjectChange,
  deleteTask
)

router.post(
  '/:id/tasks/:taskId/comments',
  authenticateToken,
  validateRequest({ params: taskParamsSchema, body: commentSchema }, 'Données de création de commentaire invalides'),
  observeProjectChange,
  createComment
)
router.get(
  '/:id/tasks/:taskId/comments',
  authenticateToken,
  validateRequest({ params: taskParamsSchema }),
  getComments
)
router.get(
  '/:id/tasks/:taskId/comments/:commentId',
  authenticateToken,
  validateRequest({ params: commentParamsSchema }),
  getComment
)
router.put(
  '/:id/tasks/:taskId/comments/:commentId',
  authenticateToken,
  validateRequest({ params: commentParamsSchema, body: commentSchema }, 'Données de mise à jour de commentaire invalides'),
  observeProjectChange,
  updateComment
)
router.delete(
  '/:id/tasks/:taskId/comments/:commentId',
  authenticateToken,
  validateRequest({ params: commentParamsSchema }),
  observeProjectChange,
  deleteComment
)

export default router
