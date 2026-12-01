const mongoose = require('mongoose');
const createAdmin = require('./helpers/createAdmin');

const mongoUrl = process.env.MONGODBURL;

if (!mongoUrl) {
  console.error('MONGODBURL is not defined in environment variables');
} else {
  mongoose
    .connect(mongoUrl)
    .then(async () => {
      console.log('mongodb connected successfully');
      try {
        await createAdmin();
      } catch (adminErr) {
        console.error('Admin init error:', adminErr.message);
      }
    })
    .catch((err) => {
      console.log('mongodb connection failed', err.message);
    });
}
