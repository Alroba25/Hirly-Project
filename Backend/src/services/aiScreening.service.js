const env = require('../config/env');
const { AiScreening, SCREENING_STATUSES } = require('../models/aiScreening.model');
const { MicroInterview, INTERVIEW_STATUSES } = require('../models/microInterview.model');
const { Application } = require('../models/application.model');
const { Job } = require('../models/job.model');
const { resolveCompanyProfileId } = require('./job.service');
const { getVideoFileBuffer } = require('../utils/fileStorage');
const { readSnapshotCvExcerpt } = require('../utils/cvTextExtractor');
const aiProvider = require('../utils/aiProvider');
const { NOTIFICATION_TYPES, notifyCompanySafely } = require('./notification.service');
const AppError = require('../utils/AppError');

const startScreeningForApplication = async (companyUserId, applicationId) => {
  // Fail fast with 503 before creating or queueing any job if Gemini is not configured.
  aiProvider.assertGeminiScreeningConfigured();

  const companyId = await resolveCompanyProfileId(companyUserId);

  const application = await Application.findOne({
    _id: applicationId,
    company: companyId,
  }).lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const interview = await MicroInterview.findOne({
    application: application._id,
    company: companyId,
  }).lean();

  if (
    !interview ||
    interview.status !== INTERVIEW_STATUSES.SUBMITTED ||
    !interview.video ||
    !interview.video.storageKey
  ) {
    throw new AppError(
      'Micro-interview video must be submitted before starting AI screening.',
      409
    );
  }

  const existing = await AiScreening.findOne({ application: application._id });

  if (existing) {
    if (existing.status === SCREENING_STATUSES.COMPLETED) {
      return {
        screening: existing.toJSON(),
        statusCode: 200,
        message: 'AI screening has already been completed for this application.',
        shouldTriggerWorker: false,
      };
    }

    if (
      existing.status === SCREENING_STATUSES.PENDING ||
      existing.status === SCREENING_STATUSES.PROCESSING
    ) {
      return {
        screening: existing.toJSON(),
        statusCode: 202,
        message: 'AI screening is already queued or in progress.',
        shouldTriggerWorker: existing.status === SCREENING_STATUSES.PENDING,
      };
    }

    // Re-queue a previously failed screening atomically.
    const retried = await AiScreening.findOneAndUpdate(
      { _id: existing._id, status: SCREENING_STATUSES.FAILED },
      {
        $set: {
          status: SCREENING_STATUSES.PENDING,
          attempts: 0,
          maxAttempts: env.AI_SCREENING_MAX_ATTEMPTS,
          nextRunAt: new Date(),
          lockedAt: null,
          leaseExpiresAt: null,
          lockOwner: null,
          lastError: null,
          'screeningMeta.triggeredBy': companyUserId,
        },
      },
      { returnDocument: 'after' }
    );

    if (retried) {
      await MicroInterview.updateOne(
        { _id: interview._id },
        { $set: { aiScreeningStatus: SCREENING_STATUSES.PENDING } }
      );

      return {
        screening: retried.toJSON(),
        statusCode: 202,
        message: 'AI screening re-queued successfully.',
        shouldTriggerWorker: true,
      };
    }

    const latest = await AiScreening.findOne({ application: application._id });
    return {
      screening: latest.toJSON(),
      statusCode: 202,
      message: 'AI screening is already queued or in progress.',
      shouldTriggerWorker: false,
    };
  }

  try {
    const created = await AiScreening.create({
      application: application._id,
      microInterview: interview._id,
      questionSet: interview.questionSet,
      job: application.job,
      company: companyId,
      candidateUser: application.candidateUser,
      status: SCREENING_STATUSES.PENDING,
      attempts: 0,
      maxAttempts: env.AI_SCREENING_MAX_ATTEMPTS,
      nextRunAt: new Date(),
      screeningMeta: {
        provider: 'gemini',
        triggeredBy: companyUserId,
      },
    });

    await MicroInterview.updateOne(
      { _id: interview._id },
      { $set: { aiScreeningStatus: SCREENING_STATUSES.PENDING } }
    );

    return {
      screening: created.toJSON(),
      statusCode: 202,
      message: 'AI screening queued successfully.',
      shouldTriggerWorker: true,
    };
  } catch (error) {
    if (error && error.code === 11000) {
      const concurrent = await AiScreening.findOne({ application: application._id });
      if (concurrent) {
        return {
          screening: concurrent.toJSON(),
          statusCode: concurrent.status === SCREENING_STATUSES.COMPLETED ? 200 : 202,
          message:
            concurrent.status === SCREENING_STATUSES.COMPLETED
              ? 'AI screening has already been completed for this application.'
              : 'AI screening is already queued or in progress.',
          shouldTriggerWorker: false,
        };
      }
    }
    throw error;
  }
};

const getCompanyApplicationScreening = async (companyUserId, applicationId) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const screening = await AiScreening.findOne({
    application: applicationId,
    company: companyId,
  });

  if (!screening) {
    throw new AppError('AI screening record not found for this application.', 404);
  }

  return screening.toJSON();
};

const processScreeningJob = async (screeningJob) => {
  const startedAt = new Date();

  const [interview, application, job] = await Promise.all([
    MicroInterview.findById(screeningJob.microInterview).lean(),
    Application.findById(screeningJob.application).lean(),
    Job.findById(screeningJob.job).lean(),
  ]);

  if (!interview || !interview.video || !interview.video.storageKey) {
    throw new AppError('Submitted micro-interview video is missing.', 404);
  }
  if (!application || !application.candidateSnapshot) {
    throw new AppError('Associated application snapshot is missing.', 404);
  }
  if (!job) {
    throw new AppError('Associated job position is missing.', 404);
  }

  // Read original video from private storage without modifying or deleting it.
  const videoBuffer = await getVideoFileBuffer(interview.video.storageKey);

  // Best-effort snapshot CV text context (never logs CV content).
  let cvExcerpt = '';
  if (application.candidateSnapshot.cv && application.candidateSnapshot.cv.storageKey) {
    try {
      cvExcerpt = await readSnapshotCvExcerpt(application.candidateSnapshot.cv);
    } catch {
      cvExcerpt = '';
    }
  }

  const result = await aiProvider.screenInterviewWithGemini({
    videoBuffer,
    videoMimeType: interview.video.mimeType,
    videoOriginalName: interview.video.originalName,
    questionsSnapshot: interview.questionsSnapshot,
    job,
    candidateSnapshot: application.candidateSnapshot,
    cvExcerpt,
  });

  const completedAt = new Date();
  const processingDurationMs = Math.max(0, completedAt.getTime() - startedAt.getTime());

  // Persist complete screening results together with the transition to "completed".
  const completedDoc = await AiScreening.findOneAndUpdate(
    { _id: screeningJob._id, lockOwner: screeningJob.lockOwner },
    {
      $set: {
        status: SCREENING_STATUSES.COMPLETED,
        fullTranscript: result.fullTranscript,
        questionEvaluations: result.questionEvaluations,
        summary: result.summary,
        lastError: null,
        lockedAt: null,
        leaseExpiresAt: null,
        lockOwner: null,
        'screeningMeta.provider': result.provider,
        'screeningMeta.transcriptionModel': result.transcriptionModel,
        'screeningMeta.evaluationModel': result.evaluationModel,
        'screeningMeta.startedAt': startedAt,
        'screeningMeta.completedAt': completedAt,
        'screeningMeta.processingDurationMs': processingDurationMs,
      },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!completedDoc) {
    throw new AppError('Screening lease was lost before saving results.', 409);
  }

  await MicroInterview.updateOne(
    { _id: interview._id },
    { $set: { aiScreeningStatus: SCREENING_STATUSES.COMPLETED } }
  );

  await notifyCompanySafely(screeningJob.company, {
    type: NOTIFICATION_TYPES.AI_SCREENING_COMPLETED,
    title: 'AI screening completed',
    message: `AI screening results for "${job.title}" are ready for review.`,
    metadata: {
      applicationId: screeningJob.application,
      jobId: screeningJob.job,
      interviewId: screeningJob.microInterview,
      screeningId: screeningJob._id,
      status: SCREENING_STATUSES.COMPLETED,
    },
    dedupeKey: `ai_screening_completed:${screeningJob._id}`,
  });

  return completedDoc.toJSON();
};

module.exports = {
  startScreeningForApplication,
  getCompanyApplicationScreening,
  processScreeningJob,
};
