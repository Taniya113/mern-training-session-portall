const express = require('express');
const router = express.Router();
const {
  getTrainees,
  createTrainee,
  updateTrainee,
  updateTraineeStatus,
  deleteTrainee,
} = require('../app/trainee/controller/trainee.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  traineeSchema,
  traineeStatusSchema,
} = require('../app/trainee/validation/trainee.validation');

router.get('/', authenticate, getTrainees);
router.post('/', authenticate, authorizeRoles('Admin'), validate(traineeSchema), createTrainee);
router.put('/:id', authenticate, authorizeRoles('Admin'), validate(traineeSchema), updateTrainee);
router.patch(
  '/:id/status',
  authenticate,
  authorizeRoles('Admin'),
  validate(traineeStatusSchema),
  updateTraineeStatus
);
router.delete('/:id', authenticate, authorizeRoles('Admin'), deleteTrainee);

module.exports = router;
