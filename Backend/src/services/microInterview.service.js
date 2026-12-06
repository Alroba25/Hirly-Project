const fsp = require('node:fs/promises');
const {
  MicroInterview,
  INTERVIEW_STATUSES,
  VIDEO_MIME_TYPES,
} = require('../models/microInterview.model');
const { InterviewQuestionSet } = require('../models/interviewQuestionSet.model');
const { Application, APPLICATION_STATUSES } = require('../models/application.model');
const { resolveCompanyProfileId } = require('./job.service');
const {
  saveVideoFile,
  saveVideoFromTempFile,
  getVideoFileStat,
  getVideoFileStream,
  deleteVideoFile,
} = require('../utils/fileStorage');
const { NOTIFICATION_TYPES, notifyCompanySafely } = require('./notification.service');
const AppError = require('../utils/AppError');

const TERMINAL_APPLICATION_STATUSES = new Set([
  APPLICATION_STATUSES.REJECTED,
  APPLICATION_STATUSES.HIRED,
  APPLICATION_STATUSES.WITHDRAWN,
]);

const buildQuestionsSnapshot = (questions) =>
  [...questions]
    .sort((a, b) => a.order - b.order)
    .map((q) => ({
      questionId: q._id || null,
      order: q.order,
      questionText: q.questionText,
      category: q.category,
      difficulty: q.difficulty,
      focusSkill: q.focusSkill || null,
      estimatedDurationSeconds: q.estimatedDurationSeconds || 120,
    }));

const parseByteRange = (rangeHeader, fileSize) => {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;

  const match = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
  if (!match) return null;

  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end >= fileSize ||
    start > end
  ) {
    throw new AppError('Requested byte range is not satisfiable.', 416);
  }

  return { start, end };
};

const streamSessionVideo = async (session, rangeHeader) => {
  if (!session) {
    throw new AppError('Micro-interview session not found.', 404);
  }

  if (session.status !== INTERVIEW_STATUSES.SUBMITTED || !session.video || !session.video.storageKey) {
    throw new AppError('No submitted interview video found for this application.', 404);
  }

  if (!VIDEO_MIME_TYPES.includes(session.video.mimeType)) {
    throw new AppError('Unsupported interview video format.', 400);
  }

  // Stat file directly to determine exact byte length without opening a throwaway stream.
  const { fileSize } = await getVideoFileStat(session.video.storageKey);
  const range = parseByteRange(rangeHeader, fileSize);

  if (!range) {
    const full = await getVideoFileStream(session.video.storageKey);
    return {
      stream: full.stream,
      originalName: session.video.originalName,
      mimeType: session.video.mimeType,
      fileSize,
      isPartial: false,
    };
  }

  const ranged = await getVideoFileStream(session.video.storageKey, range);
  return {
    stream: ranged.stream,
    originalName: session.video.originalName,
    mimeType: session.video.mimeType,
    fileSize,
    start: range.start,
    end: range.end,
    isPartial: true,
  };
};

const startMicroInterview = async (candidateUserId, applicationId) => {
  const application = await Application.findOne({
    _id: applicationId,
    candidateUser: candidateUserId,
  }).lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  if (TERMINAL_APPLICATION_STATUSES.has(application.status)) {
    throw new AppError(
      `Cannot start a micro-interview for an application with status "${application.status}".`,
      409
    );
  }

  // Idempotent: return existing session if already started.
  const existing = await MicroInterview.findOne({
    application: application._id,
    candidateUser: candidateUserId,
  });

  if (existing) {
    return {
      session: existing.toJSON(),
      alreadyStarted: true,
    };
  }

  const questionSet = await InterviewQuestionSet.findOne({
    application: application._id,
    candidateUser: candidateUserId,
  }).lean();

  if (!questionSet || !Array.isArray(questionSet.questions) || questionSet.questions.length === 0) {
    throw new AppError('Interview questions have not been generated for this application yet.', 400);
  }

  try {
    const created = await MicroInterview.create({
      application: application._id,
      questionSet: questionSet._id,
      job: application.job,
      company: application.company,
      candidateUser: candidateUserId,
      status: INTERVIEW_STATUSES.IN_PROGRESS,
      questionsSnapshot: buildQuestionsSnapshot(questionSet.questions),
      video: null,
      startedAt: new Date(),
      submittedAt: null,
      aiScreeningStatus: 'not_started',
    });

    return {
      session: created.toJSON(),
      alreadyStarted: false,
    };
  } catch (error) {
    if (error && error.code === 11000) {
      const saved = await MicroInterview.findOne({
        application: application._id,
        candidateUser: candidateUserId,
      });
      if (saved) {
        return {
          session: saved.toJSON(),
          alreadyStarted: true,
        };
      }
    }
    throw error;
  }
};

const getCandidateMicroInterview = async (candidateUserId, applicationId) => {
  const session = await MicroInterview.findOne({
    application: applicationId,
    candidateUser: candidateUserId,
  });

  if (!session) {
    throw new AppError('Micro-interview session not found.', 404);
  }

  return session.toJSON();
};

const submitMicroInterviewVideo = async (candidateUserId, applicationId, validatedVideo) => {
  const tempPath = validatedVideo && validatedVideo.tempPath ? validatedVideo.tempPath : null;

  try {
    const application = await Application.findOne({
      _id: applicationId,
      candidateUser: candidateUserId,
    }).lean();

    if (!application) {
      throw new AppError('Application not found.', 404);
    }

    if (TERMINAL_APPLICATION_STATUSES.has(application.status)) {
      throw new AppError(
        `Cannot submit an interview video for an application with status "${application.status}".`,
        409
      );
    }

    const session = await MicroInterview.findOne({
      application: application._id,
      candidateUser: candidateUserId,
    }).lean();

    if (!session) {
      throw new AppError('Start the micro-interview session before uploading your video.', 404);
    }

    if (session.status === INTERVIEW_STATUSES.SUBMITTED || (session.video && session.video.storageKey)) {
      throw new AppError('Interview video has already been submitted and cannot be replaced.', 409);
    }

    const { storageKey, storageProvider } = tempPath
      ? await saveVideoFromTempFile({
          userId: candidateUserId,
          tempPath,
          extension: validatedVideo.extension,
        })
      : await saveVideoFile({
          userId: candidateUserId,
          buffer: validatedVideo.buffer,
          extension: validatedVideo.extension,
        });

    const newVideo = {
      originalName: validatedVideo.originalName,
      storageKey,
      storageProvider,
      mimeType: validatedVideo.mimeType,
      sizeBytes: validatedVideo.sizeBytes,
      uploadedAt: new Date(),
    };

    let updated;
    try {
      // Atomic conditional update ensures only one video submission can ever succeed.
      updated = await MicroInterview.findOneAndUpdate(
        {
          _id: session._id,
          candidateUser: candidateUserId,
          status: INTERVIEW_STATUSES.IN_PROGRESS,
          video: null,
        },
        {
          $set: {
            video: newVideo,
            status: INTERVIEW_STATUSES.SUBMITTED,
            submittedAt: new Date(),
            aiScreeningStatus: 'pending',
          },
        },
        { returnDocument: 'after', runValidators: true }
      );
    } catch (error) {
      await deleteVideoFile(storageKey).catch(() => {});
      throw error;
    }

    if (!updated) {
      await deleteVideoFile(storageKey).catch(() => {});
      throw new AppError('Interview video has already been submitted and cannot be replaced.', 409);
    }

    await notifyCompanySafely(updated.company, {
      type: NOTIFICATION_TYPES.MICRO_INTERVIEW_SUBMITTED,
      title: 'Micro-interview video submitted',
      message: 'A candidate has submitted their micro-interview video.',
      metadata: {
        applicationId: updated.application,
        jobId: updated.job,
        interviewId: updated._id,
      },
      dedupeKey: `micro_interview_submitted:${updated._id}`,
    });

    return updated.toJSON();
  } finally {
    if (tempPath) {
      await fsp.unlink(tempPath).catch(() => {});
    }
  }
};

const getCandidateInterviewVideo = async (candidateUserId, applicationId, rangeHeader) => {
  const session = await MicroInterview.findOne({
    application: applicationId,
    candidateUser: candidateUserId,
  }).lean();

  return streamSessionVideo(session, rangeHeader);
};

const getCompanyMicroInterview = async (companyUserId, applicationId) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const session = await MicroInterview.findOne({
    application: applicationId,
    company: companyId,
  });

  if (!session) {
    throw new AppError('Micro-interview session not found for this application.', 404);
  }

  return session.toJSON();
};

const getCompanyInterviewVideo = async (companyUserId, applicationId, rangeHeader) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const session = await MicroInterview.findOne({
    application: applicationId,
    company: companyId,
  }).lean();

  return streamSessionVideo(session, rangeHeader);
};

module.exports = {
  startMicroInterview,
  getCandidateMicroInterview,
  submitMicroInterviewVideo,
  getCandidateInterviewVideo,
  getCompanyMicroInterview,
  getCompanyInterviewVideo,
};
