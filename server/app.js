var fs = require('fs');
var path = require('path');

var envPath = path.join(__dirname, '.env');
if (typeof process.loadEnvFile === 'function' && fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

var createError = require('http-errors');
var express = require('express');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var cors = require("cors")

require("dotenv").config()

var indexRouter = require('./routes/index');
var authRouter = require('./routes/auth');
var usersRouter = require('./routes/users');
var sessionsRouter = require('./routes/sessions');
var traineesRouter = require('./routes/trainees');

var connectDB = require('./db');

var app = express();
app.set('trust proxy', 1);

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

var configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(function(origin) {
    return origin.trim().replace(/\/+$/, '');
  })
  .filter(Boolean);

app.use(
  cors({
    origin: function(origin, callback) {
      if (!origin) return callback(null, true);
      var normalized = origin.replace(/\/+$/, '');
      if (
        configuredOrigins.includes(normalized) ||
        configuredOrigins.includes('*') ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use('/', indexRouter);
app.get('/api/health', function(req, res) {
  res.json({ status: 'ok' });
});
app.use('/api', async function(req, res, next) {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/trainees', traineesRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ message: 'API endpoint not found' });
  }
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    const status = err.status || (err.name === 'ValidationError' ? 400 : 500);
    return res.status(status).json({
      message: err.message || 'Internal server error',
    });
  }

  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
