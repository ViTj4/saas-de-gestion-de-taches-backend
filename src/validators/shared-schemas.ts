import Joi from 'joi'

export const createTrimmedString = () => Joi.string().custom(
  value => value.trim(),
  'whitespace normalization'
)

export const emailSchema       = Joi.string().email({ tlds: { allow: false } })
export const objectIdSchema    = Joi.string().pattern(/^[a-f\d]{24}$/i)
export const prioritySchema    = Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'URGENT')
export const statusSchema      = Joi.string().valid('TODO', 'IN_PROGRESS', 'DONE', 'CANCELLED')
export const dueDateSchema     = Joi.string().isoDate().allow('', null)
export const assigneeIdsSchema = Joi.array().items(objectIdSchema)

export const projectParamsSchema     = Joi.object({ id: objectIdSchema.required() }).required()
export const taskParamsSchema        = projectParamsSchema.keys({ taskId: objectIdSchema.required() })
export const commentParamsSchema     = taskParamsSchema.keys({ commentId: objectIdSchema.required() })
export const contributorParamsSchema = projectParamsSchema.keys({ userId: objectIdSchema.required() })

export const validationMessages = {
  'any.required'       : '{#label} est requis',
  'any.only'           : '{#label} contient une valeur non autorisée',
  'any.invalid'        : '{#label} contient une valeur invalide',
  'string.base'        : '{#label} doit être une chaîne de caractères',
  'string.empty'       : '{#label} ne peut pas être vide',
  'string.min'         : '{#label} doit contenir au moins {#limit} caractères',
  'string.max'         : '{#label} ne peut pas dépasser {#limit} caractères',
  'string.email'       : '{#label} doit être une adresse email valide',
  'string.pattern.base': '{#label} ne respecte pas le format attendu',
  'string.isoDate'     : '{#label} doit être une date ISO valide',
  'array.base'         : '{#label} doit être un tableau',
  'object.base'        : '{#label} doit être un objet',
  'object.unknown'     : '{#label} est un champ non autorisé'
}
