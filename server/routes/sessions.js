const express = require('express');
const router = express.Router();
const {
  getPublicOverview,
  getDashboardStats,
  getSessions,
  getSessionById,
  createSession,
  updateSession,
  deleteSession,
  enrolTrainee,
  unenrolTrainee,
} = require('../app/session/controller/session.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createSessionSchema,
  updateSessionSchema,
  enrolTraineeSchema,
} = require('../app/session/validation/session.validation');

router.get('/public-overview', getPublicOverview);
router.get('/dashboard', authenticate, getDashboardStats);
router.get('/', authenticate, getSessions);
router.get('/:id', authenticate, getSessionById);
router.post('/', authenticate, authorizeRoles('Admin'), validate(createSessionSchema), createSession);
router.put('/:id', authenticate, validate(updateSessionSchema), updateSession);
router.delete('/:id', authenticate, authorizeRoles('Admin'), deleteSession);
router.post('/:id/enrol', authenticate, authorizeRoles('Admin'), validate(enrolTraineeSchema), enrolTrainee);
router.delete('/:id/enrol/:traineeId', authenticate, authorizeRoles('Admin'), unenrolTrainee);

module.exports = router;
