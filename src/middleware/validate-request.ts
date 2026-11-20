import { RequestHandler } from 'express'
import { Schema } from 'joi'
import { sendValidationError } from '../utils/response'
import { validationMessages } from '../validators/shared-schemas'

type RequestSection = 'body' | 'params' | 'query'
type RequestSchemas = Partial<Record<RequestSection, Schema>>

/** Validate every section before publishing sanitized input to controllers. */
export const validateRequest = (
  schemas: RequestSchemas,
  message = 'Données de requête invalides'
): RequestHandler => (req, res, next) => {
  const sections = Object.keys(schemas) as RequestSection[]
  const results = sections.map(section => {
    const schema = schemas[section] as Schema
    const result = schema.validate(req[section], {
      abortEarly: false,
      convert: false,
      // Controllers previously ignored extra keys; keep that contract for objects.
      stripUnknown: { objects: true, arrays: false },
      messages: validationMessages
    })
    return { section, result }
  })

  const errors = results.flatMap(({ section, result }) => (
    result.error ? result.error.details.map(detail => ({
      field: detail.path.join('.') || section,
      message: detail.message
    })) : []
  ))

  if (errors.length > 0) {
    sendValidationError(res, message, errors)
    return
  }

  results.forEach(({ section, result }) => {
    req[section] = result.value
  })
  next()
}
