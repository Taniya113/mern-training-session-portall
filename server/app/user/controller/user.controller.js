const mongoose = require('mongoose');
const User = require('../model/user.model');
const Session = require('../../session/model/session.model');
const { hashPassword, verifyPassword, signToken } = require('../../../utils/auth.util');

const otpStore = new Map();
const OTP_TTL_MS = 5 * 60 * 1000;

async function register(req, res, next) {
  try {
    const { name, email, password, role, specialization } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    if (role === 'Admin') {
      const existingAdmin = await User.findOne({ role: 'Admin' });
      if (existingAdmin) {
        return res.status(409).json({
          message: 'An Admin account already exists. Only one Admin is allowed.',
        });
      }
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashPassword(password),
      role,
      specialization: role === 'Instructor' && specialization ? specialization.trim() : '',
    });

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
    });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.status(201).json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        status: user.status,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !verifyPassword(password, user.password)) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (user.status === 'Inactive') {
      return res.status(403).json({ message: 'Your account is inactive. Please contact an administrator.' });
    }

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
    });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        status: user.status,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function requestForgotOtp(req, res, next) {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ message: 'No account found with this email' });
    }
    if (user.status === 'Inactive') {
      return res.status(403).json({ message: 'Your account is inactive. Please contact an administrator.' });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(normalizedEmail, {
      otp,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    return res.json({
      message: 'OTP generated (Testing Mode)',
      otp,
    });
  } catch (err) {
    next(err);
  }
}

async function verifyForgotOtp(req, res, next) {
  try {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const submittedOtp = req.body.otp.trim();

    const record = otpStore.get(normalizedEmail);
    if (!record || record.expiresAt < Date.now()) {
      otpStore.delete(normalizedEmail);
      return res.status(400).json({ message: 'OTP expired or not requested. Please resend OTP.' });
    }

    if (record.otp !== submittedOtp) {
      return res.status(400).json({ message: 'Invalid OTP. Please try again.' });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.status === 'Inactive') {
      return res.status(403).json({ message: 'Your account is inactive. Please contact an administrator.' });
    }

    otpStore.delete(normalizedEmail);

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
    });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.json({
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        status: user.status,
      },
    });
  } catch (err) {
    next(err);
  }
}

function logout(req, res) {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return res.json({ message: 'Logged out successfully' });
}

function getMe(req, res) {
  return res.json({ user: req.user });
}

async function updateProfile(req, res, next) {
  try {
    const { name, email, specialization } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const duplicate = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id },
    });
    if (duplicate) {
      return res.status(409).json({ message: 'Another account with this email already exists' });
    }

    const updateFields = {
      name: name.trim(),
      email: normalizedEmail,
    };

    if (req.user.role === 'Instructor' && specialization !== undefined) {
      updateFields.specialization = specialization.trim();
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updateFields, {
      new: true,
      runValidators: true,
    }).select('-password');

    return res.json({ user: updatedUser });
  } catch (err) {
    next(err);
  }
}

async function getInstructors(req, res, next) {
  try {
    const instructors = await User.find({ role: 'Instructor' })
      .select('name email role specialization status')
      .sort({ name: 1 });

    return res.json({ instructors });
  } catch (err) {
    next(err);
  }
}

async function createInstructor(req, res, next) {
  try {
    const { name, email, password, specialization } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists' });
    }

    const instructor = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashPassword(password),
      role: 'Instructor',
      specialization: specialization ? specialization.trim() : '',
    });

    return res.status(201).json({
      instructor: {
        _id: instructor._id,
        name: instructor.name,
        email: instructor.email,
        role: instructor.role,
        specialization: instructor.specialization,
        status: instructor.status,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateInstructor(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid instructor ID' });
    }

    const { name, email, specialization, status } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const duplicate = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: id },
    });
    if (duplicate) {
      return res.status(409).json({ message: 'Another user with this email already exists' });
    }

    const updateFields = {
      name: name.trim(),
      email: normalizedEmail,
      specialization: specialization !== undefined ? specialization.trim() : '',
    };
    if (status) {
      updateFields.status = status;
    }

    const instructor = await User.findOneAndUpdate(
      { _id: id, role: 'Instructor' },
      updateFields,
      { new: true, runValidators: true }
    ).select('name email role specialization status');

    if (!instructor) {
      return res.status(404).json({ message: 'Instructor not found' });
    }

    return res.json({ instructor });
  } catch (err) {
    next(err);
  }
}

async function updateInstructorStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid instructor ID' });
    }

    const instructor = await User.findOneAndUpdate(
      { _id: id, role: 'Instructor' },
      { status: req.body.status },
      { new: true, runValidators: true }
    ).select('name email role specialization status');

    if (!instructor) {
      return res.status(404).json({ message: 'Instructor not found' });
    }

    return res.json({ instructor });
  } catch (err) {
    next(err);
  }
}

async function deleteInstructor(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid instructor ID' });
    }

    const assignedCount = await Session.countDocuments({ instructor: id });
    if (assignedCount > 0) {
      return res.status(400).json({
        message: `Cannot delete instructor assigned to ${assignedCount} session(s). Reassign or delete those sessions first.`,
      });
    }

    const instructor = await User.findOneAndDelete({ _id: id, role: 'Instructor' });
    if (!instructor) {
      return res.status(404).json({ message: 'Instructor not found' });
    }

    return res.json({ message: 'Instructor deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  requestForgotOtp,
  verifyForgotOtp,
  logout,
  getMe,
  updateProfile,
  getInstructors,
  createInstructor,
  updateInstructor,
  updateInstructorStatus,
  deleteInstructor,
};
