const express = require('express');
const router = express.Router();
const {
  register,
  login,
  requestForgotOtp,
  verifyForgotOtp,
  logout,
  getMe,
  updateProfile,
} = require('../app/user/controller/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  loginSchema,
  registerSchema,
  updateProfileSchema,
  forgotOtpSchema,
  verifyOtpSchema,
} = require('../app/user/validation/user.validation');

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/forgot-otp', validate(forgotOtpSchema), requestForgotOtp);
router.post('/verify-otp', validate(verifyOtpSchema), verifyForgotOtp);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.put('/profile', authenticate, validate(updateProfileSchema), updateProfile);

module.exports = router;
