const User = require('./app/user/model/user.model');
const Trainee = require('./app/trainee/model/trainee.model');
const Session = require('./app/session/model/session.model');
const { hashPassword } = require('./utils/auth.util');

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return;
  }

  if (force) {
    await Promise.all([
      Session.deleteMany({}),
      Trainee.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const [admin, instructor1, instructor2] = await User.create([
    {
      name: 'Admin User',
      email: 'admin@portal.com',
      password: hashPassword('Admin@123'),
      role: 'Admin',
      specialization: 'Program Administration',
    },
    {
      name: 'Rahul Sharma',
      email: 'rahul@portal.com',
      password: hashPassword('Instructor@123'),
      role: 'Instructor',
      specialization: 'MERN Stack & System Design',
    },
    {
      name: 'Priya Verma',
      email: 'priya@portal.com',
      password: hashPassword('Instructor@123'),
      role: 'Instructor',
      specialization: 'Cloud, DevOps & Testing',
    },
  ]);

  const trainees = await Trainee.create([
    {
      name: 'Aarav Mehta',
      email: 'aarav.mehta@company.com',
      phone: '9876543210',
      department: 'Engineering',
    },
    {
      name: 'Sneha Patel',
      email: 'sneha.patel@company.com',
      phone: '9876543211',
      department: 'Engineering',
    },
    {
      name: 'Vikram Nair',
      email: 'vikram.nair@company.com',
      phone: '9876543212',
      department: 'QA',
    },
    {
      name: 'Ananya Iyer',
      email: 'ananya.iyer@company.com',
      phone: '9876543213',
      department: 'Product',
    },
    {
      name: 'Rohan Das',
      email: 'rohan.das@company.com',
      phone: '9876543214',
      department: 'DevOps',
    },
  ]);

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  await Session.create([
    {
      name: 'React 19 & Modern State Patterns',
      description: 'Deep dive into React hooks, concurrent rendering, and clean component architecture.',
      instructor: instructor1._id,
      dateTime: new Date(now + 2 * dayMs),
      maxCapacity: 4,
      trainees: [trainees[0]._id, trainees[1]._id],
      status: 'Scheduled',
    },
    {
      name: 'Node.js & Express REST API Security',
      description: 'Authentication, role-based access control, validation, and error handling.',
      instructor: instructor1._id,
      dateTime: new Date(now),
      maxCapacity: 5,
      trainees: [trainees[0]._id, trainees[2]._id, trainees[3]._id],
      status: 'In Progress',
    },
    {
      name: 'Docker & CI/CD Fundamentals',
      description: 'Containerizing MERN applications with multi-stage builds and Docker Compose.',
      instructor: instructor2._id,
      dateTime: new Date(now + 5 * dayMs),
      maxCapacity: 3,
      trainees: [trainees[4]._id],
      status: 'Scheduled',
    },
    {
      name: 'MongoDB Indexing & Aggregation',
      description: 'Schema design, compound indexes, and aggregation pipelines for production.',
      instructor: instructor2._id,
      dateTime: new Date(now - 3 * dayMs),
      maxCapacity: 6,
      trainees: [trainees[1]._id, trainees[2]._id, trainees[4]._id],
      status: 'Completed',
    },
  ]);

  console.log('Sample training portal data seeded successfully');
}

if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const mongoose = require('mongoose');

  const envPath = path.join(__dirname, '.env');
  if (typeof process.loadEnvFile === 'function' && fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }

  const mongoUrl = process.env.MONGODBURL || 'mongodb://localhost:27017/demo';
  mongoose
    .connect(mongoUrl)
    .then(async () => {
      await seedDatabase({ force: true });
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
