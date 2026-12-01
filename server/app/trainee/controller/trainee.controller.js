const mongoose = require('mongoose');
const Trainee = require('../model/trainee.model');
const Session = require('../../session/model/session.model');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function getTrainees(req, res, next) {
  try {
    const { search } = req.query;
    const filter = {};

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const trainees = await Trainee.find(filter).sort({ createdAt: -1 });
    return res.json({ trainees });
  } catch (err) {
    next(err);
  }
}

async function createTrainee(req, res, next) {
  try {
    const { name, email, phone, department, sessionId, status } = req.body;

    if (!name || !name.trim() || !email || !email.trim()) {
      return res.status(400).json({ message: 'Trainee name and email are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Trainee.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'A trainee with this email already exists' });
    }

    let targetSession = null;
    if (sessionId) {
      if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return res.status(400).json({ message: 'Invalid training session ID' });
      }
      targetSession = await Session.findById(sessionId);
      if (!targetSession) {
        return res.status(404).json({ message: 'Selected training session not found' });
      }
      if (targetSession.status === 'Cancelled') {
        return res.status(400).json({ message: 'Cannot enrol in a cancelled session' });
      }
      if (targetSession.trainees.length >= targetSession.maxCapacity) {
        return res.status(400).json({
          message: `Session "${targetSession.name}" has reached maximum capacity (${targetSession.maxCapacity})`,
        });
      }
    }

    const trainee = await Trainee.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone ? phone.trim() : '',
      department: targetSession
        ? targetSession.name
        : department
          ? department.trim()
          : '',
      status: status || 'Active',
    });

    if (targetSession) {
      targetSession.trainees.push(trainee._id);
      await targetSession.save();
    }

    return res.status(201).json({ trainee });
  } catch (err) {
    next(err);
  }
}

async function updateTrainee(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid trainee ID' });
    }

    const { name, email, phone, department, sessionId, status } = req.body;
    if (!name || !name.trim() || !email || !email.trim()) {
      return res.status(400).json({ message: 'Trainee name and email are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const duplicate = await Trainee.findOne({
      email: normalizedEmail,
      _id: { $ne: id },
    });
    if (duplicate) {
      return res.status(409).json({ message: 'Another trainee with this email already exists' });
    }

    let targetSession = null;
    if (sessionId) {
      if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return res.status(400).json({ message: 'Invalid training session ID' });
      }
      targetSession = await Session.findById(sessionId);
      if (!targetSession) {
        return res.status(404).json({ message: 'Selected training session not found' });
      }

      const alreadyEnrolled = targetSession.trainees.some(
        (enrolledId) => enrolledId.toString() === id
      );
      if (!alreadyEnrolled) {
        if (targetSession.status === 'Cancelled') {
          return res.status(400).json({ message: 'Cannot enrol in a cancelled session' });
        }
        if (targetSession.trainees.length >= targetSession.maxCapacity) {
          return res.status(400).json({
            message: `Session "${targetSession.name}" has reached maximum capacity (${targetSession.maxCapacity})`,
          });
        }
        targetSession.trainees.push(id);
        await targetSession.save();
      }
    }

    const updateFields = {
      name: name.trim(),
      email: normalizedEmail,
      phone: phone !== undefined ? phone.trim() : '',
      department: targetSession
        ? targetSession.name
        : department !== undefined
          ? department.trim()
          : '',
    };
    if (status) {
      updateFields.status = status;
    }

    const trainee = await Trainee.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    });

    if (!trainee) {
      return res.status(404).json({ message: 'Trainee not found' });
    }

    return res.json({ trainee });
  } catch (err) {
    next(err);
  }
}

async function updateTraineeStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid trainee ID' });
    }

    const trainee = await Trainee.findByIdAndUpdate(
      id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!trainee) {
      return res.status(404).json({ message: 'Trainee not found' });
    }

    return res.json({ trainee });
  } catch (err) {
    next(err);
  }
}

async function deleteTrainee(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid trainee ID' });
    }

    const trainee = await Trainee.findByIdAndDelete(id);
    if (!trainee) {
      return res.status(404).json({ message: 'Trainee not found' });
    }

    await Session.updateMany({ trainees: id }, { $pull: { trainees: id } });

    return res.json({ message: 'Trainee deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTrainees,
  createTrainee,
  updateTrainee,
  updateTraineeStatus,
  deleteTrainee,
};
