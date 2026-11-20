import Joi from 'joi'
import {
  createTrimmedString,
  prioritySchema,
  statusSchema,
  dueDateSchema,
  assigneeIdsSchema
} from './shared-schemas'

const taskTitleSchema   = createTrimmedString().min(2).max(200)
const descriptionSchema = createTrimmedString().max(1000).allow('')

export const createTaskSchema = Joi.object({
  title      : taskTitleSchema.required(),
  description: descriptionSchema.allow(null),
  priority   : prioritySchema,
  dueDate    : dueDateSchema,
  assigneeIds: assigneeIdsSchema
}).required()

export const updateTaskSchema = Joi.object({
  title      : taskTitleSchema,
  description: descriptionSchema,
  status     : statusSchema,
  priority   : prioritySchema,
  dueDate    : dueDateSchema,
  assigneeIds: assigneeIdsSchema
}).required()
