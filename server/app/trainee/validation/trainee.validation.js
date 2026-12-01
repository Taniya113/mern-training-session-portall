const Joi = require('joi');

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const traineeSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required().messages({
    'string.empty': 'Trainee name is required',
    'any.required': 'Trainee name is required',
  }),
  email: Joi.string().trim().email().required().messages({
    'string.empty': 'Trainee email is required',
    'string.email': 'Please provide a valid email',
    'any.required': 'Trainee email is required',
  }),
  phone: Joi.string().trim().allow('').optional(),
  department: Joi.string().trim().allow('').optional(),
  sessionId: Joi.string().pattern(objectIdPattern).allow('').optional().messages({
    'string.pattern.base': 'Invalid training session selected',
  }),
  status: Joi.string().valid('Active', 'Inactive').optional(),
});

const traineeStatusSchema = Joi.object({
  status: Joi.string().valid('Active', 'Inactive').required().messages({
    'any.only': 'Status must be Active or Inactive',
    'any.required': 'Status is required',
  }),
});

module.exports = {
  traineeSchema,
  traineeStatusSchema,
};
