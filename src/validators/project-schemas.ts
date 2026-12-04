import Joi                                  from 'joi'
import { createTrimmedString, emailSchema } from './shared-schemas'

const projectNameSchema = createTrimmedString().min(2).max(100)
const descriptionSchema = createTrimmedString().max(500).allow('')

export const createProjectSchema = Joi.object({
  name        : projectNameSchema.required(),
  description : descriptionSchema.allow(null),
  contributors: Joi.array().items(emailSchema)
}).required()

export const updateProjectSchema = Joi.object({
  name       : projectNameSchema,
  description: descriptionSchema
}).required()

export const addContributorSchema = Joi.object({
  email: emailSchema.required(),
  role : Joi.string().valid('ADMIN', 'CONTRIBUTOR')
}).required()

export const searchUsersQuerySchema = Joi.object({
  query: createTrimmedString().max(100).allow('').default(''),
  page: Joi.number().integer().min(1).max(10000).prefs({ convert: true }).default(1)
}).required()
