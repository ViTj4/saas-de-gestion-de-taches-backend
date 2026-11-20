import { ErrorRequestHandler } from 'express'
import { sendValidationError } from '../utils/response'

export const handleInvalidJson: ErrorRequestHandler = (error, req, res, next) => {
  if (error.type === 'entity.parse.failed' && error.status === 400) {
    sendValidationError(res, 'Données de requête invalides', [
      { field: 'body', message: 'Le corps de la requête doit être un objet JSON valide' }
    ])
    return
  }
  next(error)
}
