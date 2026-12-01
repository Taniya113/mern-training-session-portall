const User = require('../app/user/model/user.model');
const { hashPassword } = require('../utils/auth.util');

async function createAdmin() {
  const name = process.env.ADMIN_NAME || 'Admin User';
  const email = (process.env.ADMIN_EMAIL || 'admin@portal.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';

  const existingAdmin = await User.findOne({
    $or: [{ role: 'Admin' }, { email }],
  });

  if (existingAdmin) {
    const message = `Admin already exists (${existingAdmin.email})`;
    console.log(message);
    return { created: false, message, admin: existingAdmin };
  }

  const admin = await User.create({
    name,
    email,
    password: hashPassword(password),
    role: 'Admin',
    specialization: 'Program Administration',
  });

  const message = `Admin created successfully (${admin.email})`;
  console.log(message);
  return {
    created: true,
    message,
    admin: {
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    },
  };
}

if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const mongoose = require('mongoose');

  const envPath = path.join(__dirname, '..', '.env');
  if (typeof process.loadEnvFile === 'function' && fs.existsSync(envPath)) {
    process.loadEnvFile(envPath);
  }

  const mongoUrl = process.env.MONGODBURL || 'mongodb://localhost:27017/demo';
  mongoose
    .connect(mongoUrl)
    .then(async () => {
      await createAdmin();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Failed to create admin:', err.message);
      process.exit(1);
    });
}

module.exports = createAdmin;
