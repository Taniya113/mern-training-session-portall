const express = require('express');
const router = express.Router();
const {
  getInstructors,
  createInstructor,
  updateInstructor,
  updateInstructorStatus,
  deleteInstructor,
} = require('../app/user/controller/user.controller');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createInstructorSchema,
  updateInstructorSchema,
  userStatusSchema,
} = require('../app/user/validation/user.validation');

router.get('/instructors', authenticate, getInstructors);
router.post(
  '/instructors',
  authenticate,
  authorizeRoles('Admin'),
  validate(createInstructorSchema),
  createInstructor
);
router.put(
  '/instructors/:id',
  authenticate,
  authorizeRoles('Admin'),
  validate(updateInstructorSchema),
  updateInstructor
);
router.patch(
  '/instructors/:id/status',
  authenticate,
  authorizeRoles('Admin'),
  validate(userStatusSchema),
  updateInstructorStatus
);
router.delete(
  '/instructors/:id',
  authenticate,
  authorizeRoles('Admin'),
  deleteInstructor
);

module.exports = router;
