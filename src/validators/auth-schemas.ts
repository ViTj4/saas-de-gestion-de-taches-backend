import Joi                                  from 'joi'
import { createTrimmedString, emailSchema } from './shared-schemas'

const passwordSchema = Joi.string()
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/)
  .messages({
    'string.pattern.base': 'Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial parmi @$!%*?&'
})

export const registerSchema = Joi.object({
  email   : emailSchema.required(),
  password: passwordSchema.required(),
  name    : createTrimmedString().min(2).allow('', null)
}).required()

  // Existing passwords are checked by authentication, not by the registration policy.
export const loginSchema = Joi.object({
  email   : Joi.string().required(),
  password: Joi.string().required()
}).required()

export const updateProfileSchema = Joi.object({
  email: emailSchema,
  name : createTrimmedString().min(2)
}).required()

export const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword    : passwordSchema.invalid(Joi.ref('currentPassword')).required().messages({
    'any.invalid': 'Le nouveau mot de passe doit être différent de l\'actuel'
  })
}).required()