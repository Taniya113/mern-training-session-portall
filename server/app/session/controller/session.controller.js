const mongoose = require('mongoose');
const Session = require('../model/session.model');
const { SESSION_STATUSES } = require('../model/session.model');
const User = require('../../user/model/user.model');
const Trainee = require('../../trainee/model/trainee.model');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function populateSession(query) {
  return query
    .populate('instructor', 'name email specialization status')
    .populate('trainees', 'name email phone department status');
}

async function getPublicOverview(req, res, next) {
  try {
    const [
      totalSessions,
      upcomingSessions,
      completedSessions,
      totalInstructors,
      totalTrainees,
      adminCount,
      upcomingList,
    ] = await Promise.all([
      Session.countDocuments(),
      Session.countDocuments({ status: { $in: ['Scheduled', 'In Progress'] } }),
      Session.countDocuments({ status: 'Completed' }),
      User.countDocuments({ role: 'Instructor' }),
      Trainee.countDocuments(),
      User.countDocuments({ role: 'Admin' }),
      Session.find({ status: { $in: ['Scheduled', 'In Progress'] } })
        .select('name description dateTime maxCapacity status trainees instructor')
        .populate('instructor', 'name specialization')
        .sort({ dateTime: 1 })
        .limit(4),
    ]);

    const sessionsPreview = upcomingList.map((s) => ({
      _id: s._id,
      name: s.name,
      description: s.description,
      dateTime: s.dateTime,
      maxCapacity: s.maxCapacity,
      enrolledCount: s.trainees?.length || 0,
      status: s.status,
      instructorName: s.instructor?.name || 'TBA',
    }));

    return res.json({
      stats: {
        totalSessions,
        upcomingSessions,
        completedSessions,
        totalInstructors,
        totalTrainees,
        hasAdmin: adminCount > 0,
      },
      upcomingSessions: sessionsPreview,
    });
  } catch (err) {
    next(err);
  }
}

async function getDashboardStats(req, res, next) {
  try {
    const baseFilter =
      req.user.role === 'Instructor' ? { instructor: req.user._id } : {};

    const [
      totalSessions,
      scheduledSessions,
      inProgressSessions,
      completedSessions,
      cancelledSessions,
      totalTrainees,
      totalInstructors,
    ] = await Promise.all([
      Session.countDocuments(baseFilter),
      Session.countDocuments({ ...baseFilter, status: 'Scheduled' }),
      Session.countDocuments({ ...baseFilter, status: 'In Progress' }),
      Session.countDocuments({ ...baseFilter, status: 'Completed' }),
      Session.countDocuments({ ...baseFilter, status: 'Cancelled' }),
      Trainee.countDocuments(),
      User.countDocuments({ role: 'Instructor' }),
    ]);

    return res.json({
      stats: {
        totalSessions,
        upcomingSessions: scheduledSessions + inProgressSessions,
        scheduledSessions,
        inProgressSessions,
        completedSessions,
        cancelledSessions,
        totalTrainees,
        totalInstructors,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getSessions(req, res, next) {
  try {
    const { search, instructor, status } = req.query;
    const filter = {};

    if (req.user.role === 'Instructor') {
      filter.instructor = req.user._id;
    } else if (instructor && instructor.trim()) {
      if (!mongoose.Types.ObjectId.isValid(instructor.trim())) {
        return res.status(400).json({ message: 'Invalid instructor filter ID' });
      }
      filter.instructor = instructor.trim();
    }

    if (status && status.trim()) {
      if (!SESSION_STATUSES.includes(status.trim())) {
        return res.status(400).json({ message: 'Invalid session status filter' });
      }
      filter.status = status.trim();
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const sessions = await populateSession(
      Session.find(filter).sort({ dateTime: 1 })
    );

    return res.json({ sessions });
  } catch (err) {
    next(err);
  }
}

async function getSessionById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID' });
    }

    const session = await populateSession(Session.findById(id));
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    if (
      req.user.role === 'Instructor' &&
      session.instructor._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: 'Access denied: you can only view your assigned sessions',
      });
    }

    return res.json({ session });
  } catch (err) {
    next(err);
  }
}

async function createSession(req, res, next) {
  try {
    const { name, description, instructor, dateTime, maxCapacity, status } = req.body;

    if (!name || !name.trim() || !description || !description.trim()) {
      return res.status(400).json({ message: 'Session name and description are required' });
    }
    if (!instructor || !mongoose.Types.ObjectId.isValid(instructor)) {
      return res.status(400).json({ message: 'Valid assigned instructor is required' });
    }

    const assignedInstructor = await User.findOne({ _id: instructor, role: 'Instructor' });
    if (!assignedInstructor) {
      return res.status(404).json({ message: 'Assigned instructor not found' });
    }

    const parsedDate = new Date(dateTime);
    if (!dateTime || Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Valid date and time is required' });
    }

    const capacityNum = Number(maxCapacity);
    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      return res.status(400).json({ message: 'Maximum capacity must be a positive integer' });
    }

    if (status && !SESSION_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid session status' });
    }

    const created = await Session.create({
      name: name.trim(),
      description: description.trim(),
      instructor: assignedInstructor._id,
      dateTime: parsedDate,
      maxCapacity: capacityNum,
      status: status || 'Scheduled',
    });

    const session = await populateSession(Session.findById(created._id));
    return res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
}

async function updateSession(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID' });
    }

    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const isInstructor = req.user.role === 'Instructor';
    if (isInstructor && session.instructor.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied: you can only update your assigned sessions',
      });
    }

    const { name, description, instructor, dateTime, maxCapacity, status } = req.body;

    if (status !== undefined) {
      if (!SESSION_STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid session status' });
      }
      session.status = status;
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({ message: 'Description cannot be empty' });
      }
      session.description = description.trim();
    }

    if (!isInstructor) {
      if (name !== undefined) {
        if (!name.trim()) {
          return res.status(400).json({ message: 'Session name cannot be empty' });
        }
        session.name = name.trim();
      }

      if (instructor !== undefined) {
        if (!mongoose.Types.ObjectId.isValid(instructor)) {
          return res.status(400).json({ message: 'Invalid instructor ID' });
        }
        const assignedInstructor = await User.findOne({ _id: instructor, role: 'Instructor' });
        if (!assignedInstructor) {
          return res.status(404).json({ message: 'Assigned instructor not found' });
        }
        session.instructor = assignedInstructor._id;
      }

      if (dateTime !== undefined) {
        const parsedDate = new Date(dateTime);
        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({ message: 'Invalid date and time' });
        }
        session.dateTime = parsedDate;
      }

      if (maxCapacity !== undefined) {
        const capacityNum = Number(maxCapacity);
        if (!Number.isInteger(capacityNum) || capacityNum < 1) {
          return res.status(400).json({ message: 'Maximum capacity must be a positive integer' });
        }
        if (capacityNum < session.trainees.length) {
          return res.status(400).json({
            message: `Maximum capacity cannot be less than currently enrolled trainees (${session.trainees.length})`,
          });
        }
        session.maxCapacity = capacityNum;
      }
    }

    await session.save();
    const updated = await populateSession(Session.findById(session._id));
    return res.json({ session: updated });
  } catch (err) {
    next(err);
  }
}

async function deleteSession(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID' });
    }

    const session = await Session.findByIdAndDelete(id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    return res.json({ message: 'Session deleted successfully' });
  } catch (err) {
    next(err);
  }
}

async function enrolTrainee(req, res, next) {
  try {
    const { id } = req.params;
    const { traineeId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID' });
    }
    if (!traineeId || !mongoose.Types.ObjectId.isValid(traineeId)) {
      return res.status(400).json({ message: 'Valid trainee ID is required' });
    }

    const [session, trainee] = await Promise.all([
      Session.findById(id),
      Trainee.findById(traineeId),
    ]);

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    if (!trainee) {
      return res.status(404).json({ message: 'Trainee not found' });
    }

    const alreadyEnrolled = session.trainees.some(
      (enrolledId) => enrolledId.toString() === traineeId
    );
    if (alreadyEnrolled) {
      return res.status(409).json({ message: 'Trainee is already enrolled in this session' });
    }

    if (session.trainees.length >= session.maxCapacity) {
      return res.status(400).json({
        message: `Session has reached maximum capacity (${session.maxCapacity})`,
      });
    }

    session.trainees.push(trainee._id);
    await session.save();

    const updated = await populateSession(Session.findById(session._id));
    return res.json({ session: updated });
  } catch (err) {
    next(err);
  }
}

async function unenrolTrainee(req, res, next) {
  try {
    const { id, traineeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(traineeId)) {
      return res.status(400).json({ message: 'Invalid session or trainee ID' });
    }

    const session = await Session.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    session.trainees = session.trainees.filter(
      (enrolledId) => enrolledId.toString() !== traineeId
    );
    await session.save();

    const updated = await populateSession(Session.findById(session._id));
    return res.json({ session: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicOverview,
  getDashboardStats,
  getSessions,
  getSessionById,
  createSession,
  updateSession,
  deleteSession,
  enrolTrainee,
  unenrolTrainee,
};
