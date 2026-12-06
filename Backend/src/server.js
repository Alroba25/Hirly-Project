const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { startScreeningWorker, stopScreeningWorker } = require('./workers/aiScreening.worker');

let server;
let isShuttingDown = false;

const startServer = async () => {
  try {
    await connectDB();
    await startScreeningWorker();

    server = app.listen(env.PORT, env.HOST, () => {
      console.log(`Hirely backend running in ${env.NODE_ENV} mode on ${env.HOST}:${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\nReceived ${signal}. Shutting down gracefully...`);

  const forceTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 20000);
  if (typeof forceTimer.unref === 'function') {
    forceTimer.unref();
  }

  const closeResources = async () => {
    try {
      await stopScreeningWorker({ timeoutMs: 12000 });
    } catch (err) {
      console.error('Error stopping screening worker:', err.message);
    }
    try {
      await disconnectDB();
    } catch (err) {
      console.error('Error disconnecting MongoDB:', err.message);
    }
    process.exit(exitCode);
  };

  if (server) {
    server.close(() => {
      closeResources();
    });
    if (typeof server.closeIdleConnections === 'function') {
      server.closeIdleConnections();
    }
  } else {
    await closeResources();
  }
};

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
  shutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

startServer();
