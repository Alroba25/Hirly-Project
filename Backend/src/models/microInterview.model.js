const mongoose = require('mongoose');
const { QUESTION_CATEGORIES, QUESTION_DIFFICULTIES } = require('./interviewQuestionSet.model');

const INTERVIEW_STATUSES = Object.freeze({
  IN_PROGRESS: 'in_progress',
  SUBMITTED: 'submitted',
});

const ALLOWED_INTERVIEW_STATUSES = Object.freeze(Object.values(INTERVIEW_STATUSES));

const VIDEO_MIME_TYPES = Object.freeze(['video/mp4', 'video/webm', 'video/quicktime']);

const AI_SCREENING_STATUSES = Object.freeze([
  'not_started',
  'pending',
  'processing',
  'completed',
  'failed',
]);

const sanitizeInterviewOutput = (_doc, ret) => {
  delete ret.__v;
  if (ret.video && typeof ret.video === 'object') {
    delete ret.video.storageKey;
  }
  return ret;
};

const questionSnapshotSchema = new mongoose.Schema(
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
    category: {
      type: String,
      enum: QUESTION_CATEGORIES,
      required: true,
    },
    difficulty: {
      type: String,
      enum: QUESTION_DIFFICULTIES,
      required: true,
    },
    focusSkill: {
      type: String,
      trim: true,
      default: null,
    },
    estimatedDurationSeconds: {
      type: Number,
      default: 120,
    },
  },
  { _id: false }
);

const videoMetadataSchema = new mongoose.Schema(
  {
    originalName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    storageKey: {
      type: String,
      required: true,
      trim: true,
    },
    storageProvider: {
      type: String,
      enum: ['local', 's3', 'cloudinary'],
      default: 'local',
    },
    mimeType: {
      type: String,
      enum: VIDEO_MIME_TYPES,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    uploadedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const microInterviewSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required'],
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
      enum: ALLOWED_INTERVIEW_STATUSES,
      default: INTERVIEW_STATUSES.IN_PROGRESS,
    },
    questionsSnapshot: {
      type: [questionSnapshotSchema],
      required: true,
      immutable: true,
    },
    video: {
      type: videoMetadataSchema,
      default: null,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    aiScreeningStatus: {
      type: String,
      enum: AI_SCREENING_STATUSES,
      default: 'not_started',
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeInterviewOutput },
    toObject: { transform: sanitizeInterviewOutput },
  }
);

// Unique index on application guarantees at most one micro-interview session per application.
microInterviewSchema.index({ candidateUser: 1, application: 1 });
microInterviewSchema.index({ company: 1, application: 1 });

const MicroInterview = mongoose.model('MicroInterview', microInterviewSchema);

module.exports = {
  MicroInterview,
  INTERVIEW_STATUSES,
  ALLOWED_INTERVIEW_STATUSES,
  VIDEO_MIME_TYPES,
  AI_SCREENING_STATUSES,
};
