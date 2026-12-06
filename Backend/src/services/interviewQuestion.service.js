const { InterviewQuestionSet } = require('../models/interviewQuestionSet.model');
const { Application, APPLICATION_STATUSES } = require('../models/application.model');
const { Job } = require('../models/job.model');
const { resolveCompanyProfileId } = require('./job.service');
const { readSnapshotCvExcerpt } = require('../utils/cvTextExtractor');
const aiProvider = require('../utils/aiProvider');
const { NOTIFICATION_TYPES, notifySafely } = require('./notification.service');
const AppError = require('../utils/AppError');

const TERMINAL_STATUSES = new Set([
  APPLICATION_STATUSES.REJECTED,
  APPLICATION_STATUSES.HIRED,
  APPLICATION_STATUSES.WITHDRAWN,
]);

const serializeCandidateQuestionSet = (doc) => {
  const raw = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  return {
    _id: raw._id,
    application: raw.application,
    job: raw.job,
    questions: raw.questions || [],
    createdAt: raw.createdAt,
  };
};

const generateQuestionsForApplication = async (
  companyUserId,
  applicationId,
  { questionCount }
) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const application = await Application.findOne({
    _id: applicationId,
    company: companyId,
  }).lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  // Return saved questions immediately without calling the AI provider again.
  const existingSet = await InterviewQuestionSet.findOne({ application: application._id });
  if (existingSet) {
    return {
      questionSet: existingSet.toJSON(),
      alreadyGenerated: true,
    };
  }

  if (TERMINAL_STATUSES.has(application.status)) {
    throw new AppError(
      `Cannot generate interview questions for an application with status "${application.status}".`,
      409
    );
  }

  const job = await Job.findById(application.job).lean();
  if (!job) {
    throw new AppError('Associated job position not found.', 404);
  }

  // Always read CV strictly from application.candidateSnapshot.cv (never live CandidateProfile).
  const cvExcerpt = await readSnapshotCvExcerpt(application.candidateSnapshot?.cv);

  const aiResult = await aiProvider.generateQuestionsWithAi({
    job,
    candidateSnapshot: application.candidateSnapshot,
    cvExcerpt,
    questionCount,
  });

  try {
    const created = await InterviewQuestionSet.create({
      application: application._id,
      job: application.job,
      company: companyId,
      candidateUser: application.candidateUser,
      questions: aiResult.questions,
      generationMeta: {
        provider: aiResult.provider,
        model: aiResult.model,
        questionCount: aiResult.questions.length,
        generatedBy: companyUserId,
        generatedAt: new Date(),
        cvSnapshotName: application.candidateSnapshot?.cv?.originalName || null,
      },
    });

    await notifySafely({
      recipient: application.candidateUser,
      type: NOTIFICATION_TYPES.INTERVIEW_QUESTIONS_READY,
      title: 'Interview questions are ready',
      message: `Interview questions for "${job.title}" are ready. You can now start your micro-interview.`,
      metadata: {
        applicationId: application._id,
        jobId: application.job,
      },
      dedupeKey: `interview_questions_ready:${application._id}`,
    });

    return {
      questionSet: created.toJSON(),
      alreadyGenerated: false,
    };
  } catch (error) {
    // Handle concurrent generation race cleanly via unique index on application.
    if (error && error.code === 11000) {
      const saved = await InterviewQuestionSet.findOne({ application: application._id });
      if (saved) {
        return {
          questionSet: saved.toJSON(),
          alreadyGenerated: true,
        };
      }
    }
    throw error;
  }
};

const getCompanyApplicationQuestions = async (companyUserId, applicationId) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const questionSet = await InterviewQuestionSet.findOne({
    application: applicationId,
    company: companyId,
  });

  if (!questionSet) {
    throw new AppError('Interview questions not found for this application.', 404);
  }

  return questionSet.toJSON();
};

const getCandidateApplicationQuestions = async (candidateUserId, applicationId) => {
  const questionSet = await InterviewQuestionSet.findOne({
    application: applicationId,
    candidateUser: candidateUserId,
  });

  if (!questionSet) {
    throw new AppError('Interview questions are not available for this application yet.', 404);
  }

  return serializeCandidateQuestionSet(questionSet);
};

module.exports = {
  generateQuestionsForApplication,
  getCompanyApplicationQuestions,
  getCandidateApplicationQuestions,
};
