const mongoose = require('mongoose');

const traineeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Trainee name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Trainee email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    department: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Trainee', traineeSchema);
