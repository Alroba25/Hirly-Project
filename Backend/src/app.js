const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const AppError = require('./utils/AppError');
const { apiRateLimiter } = require('./middlewares/rateLimiter.middleware');
const notFoundHandler = require('./middlewares/notFound.middleware');
const errorHandler = require('./middlewares/error.middleware');
const routes = require('./routes');

const app = express();

// Trust first proxy (required behind reverse proxies like Render for Secure cookies & IP rate limiting)
app.set('trust proxy', 1);

// Security headers (cross-origin resource policy allows Vercel frontend to render
// authenticated/public company logos and Range-streamed interview videos from Render)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS configuration with explicit origin validation and credential support
const allowedOrigins = new Set(env.CORS_ORIGINS);

app.use(
  cors({
    origin(requestOrigin, callback) {
      // Allow non-browser / server-to-server requests (e.g., Render health checks)
      if (!requestOrigin) {
        return callback(null, true);
      }

      const normalizedOrigin = requestOrigin.trim().replace(/\/+$/, '');
      if (allowedOrigins.has(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new AppError('Origin not allowed by CORS policy.', 403));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Range'],
    exposedHeaders: ['Content-Disposition', 'Content-Range', 'Accept-Ranges', 'Content-Length'],
  })
);

// Body & cookie parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Rate limiting
app.use(apiRateLimiter);

// API routes
app.use('/', routes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
