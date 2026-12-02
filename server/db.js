const mongoose = require('mongoose');
const createAdmin = require('./helpers/createAdmin');

let cachedConnection = null;
let connectionPromise = null;
let adminInitialized = false;

async function connectDB() {
  const mongoUrl = process.env.MONGODBURL;
  if (!mongoUrl) {
    throw new Error('MONGODBURL is not defined in environment variables');
  }

  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(mongoUrl)
      .then(async (conn) => {
        cachedConnection = conn;
        console.log('mongodb connected successfully');
        if (!adminInitialized) {
          adminInitialized = true;
          try {
            await createAdmin();
          } catch (adminErr) {
            console.error('Admin init error:', adminErr.message);
          }
        }
        return conn;
      })
      .catch((err) => {
        connectionPromise = null;
        console.log('mongodb connection failed', err.message);
        throw err;
      });
  }

  return connectionPromise;
}

// Connect immediately when running locally or in Docker
if (process.env.MONGODBURL && !process.env.VERCEL) {
  connectDB().catch(() => {});
}

module.exports = connectDB;
