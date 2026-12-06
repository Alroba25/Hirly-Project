const mongoose = require('mongoose');

const SCREENING_STATUSES = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
});

const ALLOWED_SCREENING_STATUSES = Object.freeze(Object.values(SCREENING_STATUSES));

const SCREENING_RECOMMENDATIONS = Object.freeze([
  'strong_match',
  'good_match',
  'partial_match',
  'weak_match',
  'insufficient_data',
]);

const sanitizeScreeningOutput = (_doc, ret) => {
  delete ret.__v;
  delete ret.lockOwner;
  delete ret.lockedAt;
  delete ret.leaseExpiresAt;
  return ret;
};

const questionEvaluationSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
    },
    focusSkill: {
      type: String,
      trim: true,
      default: null,
    },
    answered: {
      type: Boolean,
      required: true,
    },
    answerTranscript: {
      type: String,
      trim: true,
      default: '',
    },
    startSeconds: {
      type: Number,
      min: 0,
      default: null,
    },
    endSeconds: {
      type: Number,
      min: 0,
      default: null,
    },
    relevanceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    completenessScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    clarityScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    overallQuestionScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    demonstratedSkills: {
      type: [String],
      default: [],
    },
    strengths: {
      type: [String],
      default: [],
    },
    weaknesses: {
      type: [String],
      default: [],
    },
    evidenceQuotes: {
      type: [String],
      default: [],
    },
    feedback: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const screeningSummarySchema = new mongoose.Schema(
  {
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    jobFitScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    recommendation: {
      type: String,
      enum: SCREENING_RECOMMENDATIONS,
      required: true,
    },
    demonstratedSkills: {
      type: [String],
      default: [],
    },
    missingOrWeakSkills: {
      type: [String],
      default: [],
    },
    strengths: {
      type: [String],
      default: [],
    },
    weaknesses: {
      type: [String],
      default: [],
    },
    jobAlignmentSummary: {
      type: String,
      trim: true,
      required: true,
    },
    overallExplanation: {
      type: String,
      trim: true,
      required: true,
    },
  },
  { _id: false }
);

const screeningMetaSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      trim: true,
      default: null,
    },
    transcriptionModel: {
      type: String,
      trim: true,
      default: null,
    },
    evaluationModel: {
      type: String,
      trim: true,
      default: null,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    processingDurationMs: {
      type: Number,
      min: 0,
      default: null,
    },
  },
  { _id: false }
);

const aiScreeningSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required'],
      unique: true,
      immutable: true,
    },
    microInterview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MicroInterview',
      required: [true, 'MicroInterview reference is required'],
      unique: true,
      immutable: true,
    },
    questionSet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewQuestionSet',
      required: [true, 'InterviewQuestionSet reference is required'],
      immutable: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job reference is required'],
      immutable: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CompanyProfile',
      required: [true, 'Company profile reference is required'],
      immutable: true,
    },
    candidateUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Candidate user reference is required'],
      immutable: true,
    },
    status: {
      type: String,
      required: true,
      enum: ALLOWED_SCREENING_STATUSES,
      default: SCREENING_STATUSES.PENDING,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
    },
    nextRunAt: {
      type: Date,
      default: Date.now,
    },
    lockedAt: {
      type: Date,
      default: null,
    },
    leaseExpiresAt: {
      type: Date,
      default: null,
    },
    lockOwner: {
      type: String,
      default: null,
    },
    lastError: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    fullTranscript: {
      type: String,
      default: null,
    },
    questionEvaluations: {
      type: [questionEvaluationSchema],
      default: [],
    },
    summary: {
      type: screeningSummarySchema,
      default: null,
    },
    screeningMeta: {
      type: screeningMetaSchema,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeScreeningOutput },
    toObject: { transform: sanitizeScreeningOutput },
  }
);

aiScreeningSchema.index({ company: 1, application: 1 });
aiScreeningSchema.index({ status: 1, nextRunAt: 1, leaseExpiresAt: 1 });

const AiScreening = mongoose.model('AiScreening', aiScreeningSchema);

module.exports = {
  AiScreening,
  SCREENING_STATUSES,
  ALLOWED_SCREENING_STATUSES,
  SCREENING_RECOMMENDATIONS,
};
