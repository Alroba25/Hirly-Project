const env = require('../config/env');

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';
  let isOperational = Boolean(err.isOperational);

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload.';
    isOperational = true;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    const safePath = typeof err.path === 'string' ? err.path.replace(/[^a-zA-Z0-9_.-]/g, '') : 'identifier';
    message = `Invalid ${safePath || 'identifier'} format.`;
    isOperational = true;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
    isOperational = true;
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyValue || {}).join(', ');
    message = `Duplicate value for field(s): ${fields}`;
    isOperational = true;
  } else if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = 413;
      let limitMb = env.CV_MAX_SIZE_MB;
      if (err.field === 'logo') limitMb = env.LOGO_MAX_SIZE_MB;
      else if (err.field === 'video') limitMb = env.VIDEO_MAX_SIZE_MB;
      message = `File size exceeds the maximum allowed limit of ${limitMb}MB.`;
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      statusCode = 400;
      message = 'Unexpected file field or too many files uploaded.';
    } else {
      statusCode = 400;
      message = err.message || 'Invalid file upload.';
    }
    isOperational = true;
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token. Please log in again.';
    isOperational = true;
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please log in again.';
    isOperational = true;
  }

  const status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';

  if (!isOperational || statusCode >= 500) {
    // Structured diagnostic log without headers, cookies, tokens, or request body.
    console.error('[Unhandled API Error]', {
      method: req.method,
      path: req.originalUrl ? req.originalUrl.split('?')[0] : req.path,
      statusCode,
      errorName: err && err.name ? err.name : 'Error',
      errorMessage: err && typeof err.message === 'string' ? err.message.slice(0, 300) : 'Unknown error',
    });
  }

  const response = {
    status,
    message: !isOperational && env.NODE_ENV === 'production'
      ? 'Something went wrong.'
      : message,
  };

  if (env.NODE_ENV !== 'production' && err.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

module.exports = errorHandler;
