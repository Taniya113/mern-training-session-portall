const mongoose = require('mongoose');

const SESSION_STATUSES = ['Scheduled', 'In Progress', 'Completed', 'Cancelled'];

const sessionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Session name is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assigned instructor is required'],
    },
    dateTime: {
      type: Date,
      required: [true, 'Date and time is required'],
    },
    maxCapacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Maximum capacity must be at least 1'],
    },
    trainees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Trainee',
      },
    ],
    status: {
      type: String,
      enum: SESSION_STATUSES,
      default: 'Scheduled',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Session', sessionSchema);
module.exports.SESSION_STATUSES = SESSION_STATUSES;
