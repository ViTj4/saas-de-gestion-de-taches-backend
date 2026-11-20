import Joi                     from 'joi'
import { createTrimmedString } from './shared-schemas'

export const commentSchema = Joi.object({
  content: createTrimmedString().min(1).max(2000).required()
}).required()
