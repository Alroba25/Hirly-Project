const crypto = require('node:crypto');
const env = require('../config/env');
const { AiScreening, SCREENING_STATUSES } = require('../models/aiScreening.model');
const { MicroInterview } = require('../models/microInterview.model');
const { processScreeningJob } = require('../services/aiScreening.service');
const { NOTIFICATION_TYPES, notifyCompanySafely } = require('../services/notification.service');

// Single-instance MongoDB-backed worker for MVP.
// Jobs are persisted in MongoDB with atomic leases (lockOwner + leaseExpiresAt) for
// crash recovery across restarts. Multi-instance horizontal scaling should migrate
// this dispatcher to a dedicated queue (e.g., BullMQ + Redis).
const WORKER_ID = `screening-worker-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;

const RETRYABLE_STATUS_CODES = new Set([429, 502, 503, 504]);

let pollTimer = null;
let isDraining = false;
let isStopping = false;
let activeJobId = null;
let activeJobMicroInterviewId = null;
let activeJobPromise = null;

const logWorkerEvent = (level, event, details = {}) => {
  const payload = {
    workerId: WORKER_ID,
    event,
    ...details,
  };
  if (level === 'error') {
    console.error('[AI Screening Worker]', payload);
  } else {
    console.log('[AI Screening Worker]', payload);
  }
};

const isRetryableError = (error) => {
  if (!error) return false;
  // Configuration/authentication failures are permanent until server env is fixed.
  if (
    typeof error.message === 'string' &&
    error.message.toLowerCase().includes('authentication failed')
  ) {
    return false;
  }
  if (typeof error.statusCode === 'number') {
    return RETRYABLE_STATUS_CODES.has(error.statusCode);
  }
  return true;
};

const sanitizeWorkerError = (error) => {
  if (error && error.isOperational && typeof error.message === 'string') {
    return error.message.slice(0, 500);
  }
  return 'AI screening failed due to an internal processing error.';
};

const computeRetryDelayMs = (attempts) =>
  Math.min(60000, 5000 * 2 ** Math.max(0, attempts - 1));

const recoverStaleScreeningJobs = async () => {
  const now = new Date();
  const staleJobs = await AiScreening.find({
    status: SCREENING_STATUSES.PROCESSING,
    leaseExpiresAt: { $lte: now },
  }).lean();

  let recoveredCount = 0;

  for (const job of staleJobs) {
    const maxAttempts = job.maxAttempts || env.AI_SCREENING_MAX_ATTEMPTS;
    const canRetry = (job.attempts || 0) < maxAttempts;
    const nextStatus = canRetry ? SCREENING_STATUSES.PENDING : SCREENING_STATUSES.FAILED;

    // Atomic guard ensures we never recover a job that was actively renewed or finished.
    const updated = await AiScreening.findOneAndUpdate(
      { _id: job._id, status: SCREENING_STATUSES.PROCESSING, leaseExpiresAt: { $lte: now } },
      {
        $set: {
          status: nextStatus,
          nextRunAt: now,
          lockedAt: null,
          leaseExpiresAt: null,
          lockOwner: null,
          lastError: canRetry
            ? 'Recovered after previous worker lease expired.'
            : 'Exceeded maximum screening retry attempts after worker interruption.',
        },
      },
      { returnDocument: 'after' }
    );

    if (updated) {
      recoveredCount += 1;
      await MicroInterview.updateOne(
        { _id: job.microInterview },
        { $set: { aiScreeningStatus: nextStatus } }
      );

      logWorkerEvent('info', 'stale_job_recovered', {
        screeningId: String(job._id),
        applicationId: String(job.application),
        attempts: job.attempts,
        nextStatus,
      });

      if (nextStatus === SCREENING_STATUSES.FAILED) {
        await notifyCompanySafely(job.company, {
          type: NOTIFICATION_TYPES.AI_SCREENING_FAILED,
          title: 'AI screening failed',
          message:
            'AI screening could not be completed after maximum attempts. You can retry screening from the application page.',
          metadata: {
            applicationId: job.application,
            jobId: job.job,
            interviewId: job.microInterview,
            screeningId: job._id,
            status: SCREENING_STATUSES.FAILED,
          },
          dedupeKey: `ai_screening_failed:${job._id}:${job.attempts}`,
        });
      }
    }
  }

  return recoveredCount;
};

const claimNextScreeningJob = async () => {
  if (isStopping) return null;

  const now = new Date();
  const leaseExpiresAt = new Date(now.getTime() + env.AI_SCREENING_LEASE_MS);

  // Only claim due "pending" jobs; expired "processing" leases are handled by recoverStaleScreeningJobs
  // so maxAttempts is never exceeded.
  const claimed = await AiScreening.findOneAndUpdate(
    {
      status: SCREENING_STATUSES.PENDING,
      nextRunAt: { $lte: now },
    },
    {
      $set: {
        status: SCREENING_STATUSES.PROCESSING,
        lockedAt: now,
        leaseExpiresAt,
        lockOwner: WORKER_ID,
      },
      $inc: { attempts: 1 },
    },
    { sort: { nextRunAt: 1 }, returnDocument: 'after' }
  ).lean();

  if (!claimed) return null;

  await MicroInterview.updateOne(
    { _id: claimed.microInterview },
    { $set: { aiScreeningStatus: SCREENING_STATUSES.PROCESSING } }
  );

  logWorkerEvent('info', 'job_claimed', {
    screeningId: String(claimed._id),
    applicationId: String(claimed.application),
    attempts: claimed.attempts,
    maxAttempts: claimed.maxAttempts || env.AI_SCREENING_MAX_ATTEMPTS,
  });

  return claimed;
};

const runNextScreeningJob = async () => {
  if (isStopping) return false;

  const job = await claimNextScreeningJob();
  if (!job) return false;

  activeJobId = job._id;
  activeJobMicroInterviewId = job.microInterview;

  const execute = async () => {
    try {
      await processScreeningJob(job);
      logWorkerEvent('info', 'job_completed', {
        screeningId: String(job._id),
        applicationId: String(job.application),
        attempts: job.attempts,
      });
    } catch (error) {
      const safeMessage = sanitizeWorkerError(error);
      const maxAttempts = job.maxAttempts || env.AI_SCREENING_MAX_ATTEMPTS;
      const retryable = isRetryableError(error);
      const shouldRetry = retryable && job.attempts < maxAttempts;

      const nextStatus = shouldRetry ? SCREENING_STATUSES.PENDING : SCREENING_STATUSES.FAILED;
      const retryDelayMs = shouldRetry ? computeRetryDelayMs(job.attempts) : 0;
      const nextRunAt = new Date(Date.now() + retryDelayMs);

      // Guard with lockOwner so we never overwrite state if our lease was lost.
      const updated = await AiScreening.findOneAndUpdate(
        { _id: job._id, status: SCREENING_STATUSES.PROCESSING, lockOwner: WORKER_ID },
        {
          $set: {
            status: nextStatus,
            nextRunAt,
            lockedAt: null,
            leaseExpiresAt: null,
            lockOwner: null,
            lastError: safeMessage,
          },
        },
        { returnDocument: 'after' }
      );

      if (!updated) {
        logWorkerEvent('error', 'job_lease_lost_on_error', {
          screeningId: String(job._id),
          applicationId: String(job.application),
          attempts: job.attempts,
        });
        return;
      }

      await MicroInterview.updateOne(
        { _id: job.microInterview },
        { $set: { aiScreeningStatus: nextStatus } }
      );

      logWorkerEvent('error', shouldRetry ? 'job_retry_scheduled' : 'job_failed_permanently', {
        screeningId: String(job._id),
        applicationId: String(job.application),
        attempts: job.attempts,
        maxAttempts,
        retryable,
        errorStatusCode: typeof error?.statusCode === 'number' ? error.statusCode : null,
      });

      if (nextStatus === SCREENING_STATUSES.FAILED) {
        await notifyCompanySafely(job.company, {
          type: NOTIFICATION_TYPES.AI_SCREENING_FAILED,
          title: 'AI screening failed',
          message:
            'AI screening could not be completed after maximum attempts. You can retry screening from the application page.',
          metadata: {
            applicationId: job.application,
            jobId: job.job,
            interviewId: job.microInterview,
            screeningId: job._id,
            status: SCREENING_STATUSES.FAILED,
          },
          dedupeKey: `ai_screening_failed:${job._id}:${job.attempts}`,
        });
      }
    } finally {
      activeJobId = null;
      activeJobMicroInterviewId = null;
      activeJobPromise = null;
    }
  };

  activeJobPromise = execute();
  await activeJobPromise;
  return true;
};

const drainQueue = async () => {
  if (isDraining || isStopping) return;
  isDraining = true;
  try {
    await recoverStaleScreeningJobs();
    while (!isStopping && (await runNextScreeningJob())) {
      // Drain all due jobs sequentially on this single-instance worker.
    }
  } catch (error) {
    logWorkerEvent('error', 'drain_loop_error', {
      errorName: error && error.name ? error.name : 'Error',
    });
  } finally {
    isDraining = false;
  }
};

const triggerScreeningWorker = () => {
  if (isStopping) return;
  setImmediate(() => {
    drainQueue();
  });
};

const startScreeningWorker = async () => {
  isStopping = false;
  await recoverStaleScreeningJobs().catch((error) => {
    logWorkerEvent('error', 'startup_recovery_error', {
      errorName: error && error.name ? error.name : 'Error',
    });
  });
  triggerScreeningWorker();

  if (!pollTimer) {
    pollTimer = setInterval(() => {
      drainQueue();
    }, env.AI_SCREENING_POLL_INTERVAL_MS);
    if (typeof pollTimer.unref === 'function') {
      pollTimer.unref();
    }
  }
};

const releaseActiveLeaseOnShutdown = async () => {
  if (!activeJobId) return false;

  const released = await AiScreening.findOneAndUpdate(
    { _id: activeJobId, status: SCREENING_STATUSES.PROCESSING, lockOwner: WORKER_ID },
    {
      $set: {
        status: SCREENING_STATUSES.PENDING,
        nextRunAt: new Date(),
        lockedAt: null,
        leaseExpiresAt: null,
        lockOwner: null,
        lastError: 'Re-queued due to graceful server shutdown.',
      },
    },
    { returnDocument: 'after' }
  );

  if (released && activeJobMicroInterviewId) {
    await MicroInterview.updateOne(
      { _id: activeJobMicroInterviewId },
      { $set: { aiScreeningStatus: SCREENING_STATUSES.PENDING } }
    );
    logWorkerEvent('info', 'active_lease_released_on_shutdown', {
      screeningId: String(activeJobId),
    });
    return true;
  }

  return false;
};

const stopScreeningWorker = async ({ timeoutMs = 15000 } = {}) => {
  isStopping = true;

  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }

  if (activeJobPromise) {
    let timedOut = false;
    let timer;
    await Promise.race([
      activeJobPromise,
      new Promise((resolve) => {
        timer = setTimeout(() => {
          timedOut = true;
          resolve();
        }, timeoutMs);
      }),
    ]);
    if (timer) clearTimeout(timer);

    if (timedOut && activeJobId) {
      await releaseActiveLeaseOnShutdown().catch(() => {});
    }
  }
};

const resetWorkerStateForTests = () => {
  isStopping = false;
  isDraining = false;
  activeJobId = null;
  activeJobMicroInterviewId = null;
  activeJobPromise = null;
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
};

module.exports = {
  WORKER_ID,
  isRetryableError,
  recoverStaleScreeningJobs,
  claimNextScreeningJob,
  runNextScreeningJob,
  triggerScreeningWorker,
  startScreeningWorker,
  stopScreeningWorker,
  resetWorkerStateForTests,
};
