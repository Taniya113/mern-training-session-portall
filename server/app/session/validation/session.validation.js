const Joi = require('joi');
const { SESSION_STATUSES } = require('../model/session.model');

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const createSessionSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required().messages({
    'string.empty': 'Session name is required',
    'any.required': 'Session name is required',
  }),
  description: Joi.string().trim().min(3).max(1000).required().messages({
    'string.empty': 'Description is required',
    'any.required': 'Description is required',
  }),
  instructor: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Valid assigned instructor is required',
    'any.required': 'Assigned instructor is required',
  }),
  dateTime: Joi.date().iso().required().messages({
    'date.base': 'Valid date and time is required',
    'any.required': 'Date and time is required',
  }),
  maxCapacity: Joi.number().integer().min(1).required().messages({
    'number.base': 'Maximum capacity must be a number',
    'number.min': 'Maximum capacity must be at least 1',
    'any.required': 'Maximum capacity is required',
  }),
  status: Joi.string()
    .valid(...SESSION_STATUSES)
    .optional(),
});

const updateSessionSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).optional(),
  description: Joi.string().trim().min(3).max(1000).optional(),
  instructor: Joi.string().pattern(objectIdPattern).optional().messages({
    'string.pattern.base': 'Invalid instructor ID',
  }),
  dateTime: Joi.date().iso().optional(),
  maxCapacity: Joi.number().integer().min(1).optional(),
  status: Joi.string()
    .valid(...SESSION_STATUSES)
    .optional(),
}).min(1);

const enrolTraineeSchema = Joi.object({
  traineeId: Joi.string().pattern(objectIdPattern).required().messages({
    'string.pattern.base': 'Valid trainee ID is required',
    'any.required': 'Trainee ID is required',
  }),
});

module.exports = {
  createSessionSchema,
  updateSessionSchema,
  enrolTraineeSchema,
};
