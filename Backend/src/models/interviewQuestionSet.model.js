const mongoose = require('mongoose');

const QUESTION_CATEGORIES = Object.freeze([
  'technical',
  'experience',
  'behavioral',
  'problem_solving',
  'role_specific',
]);

const QUESTION_DIFFICULTIES = Object.freeze(['easy', 'medium', 'hard']);

const sanitizeQuestionSetOutput = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const questionItemSchema = new mongoose.Schema({
  order: {
    type: Number,
    required: true,
    min: 1,
  },
  questionText: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 1000,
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
    maxlength: 80,
    default: null,
  },
  estimatedDurationSeconds: {
    type: Number,
    default: 120,
    min: 30,
    max: 600,
  },
});

const generationMetaSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      required: true,
      trim: true,
    },
    model: {
      type: String,
      required: true,
      trim: true,
    },
    questionCount: {
      type: Number,
      required: true,
      min: 1,
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    generatedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    cvSnapshotName: {
      type: String,
      trim: true,
      default: null,
    },
  },
  { _id: false }
);

const interviewQuestionSetSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: [true, 'Application reference is required'],
      unique: true,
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
    questions: {
      type: [questionItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 10,
        message: 'Question set must contain between 1 and 10 questions',
      },
    },
    generationMeta: {
      type: generationMetaSchema,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeQuestionSetOutput },
    toObject: { transform: sanitizeQuestionSetOutput },
  }
);

// Unique index on application prevents duplicate question generation even under concurrent calls.
interviewQuestionSetSchema.index({ candidateUser: 1, application: 1 });
interviewQuestionSetSchema.index({ company: 1, application: 1 });

const InterviewQuestionSet = mongoose.model('InterviewQuestionSet', interviewQuestionSetSchema);

module.exports = {
  InterviewQuestionSet,
  QUESTION_CATEGORIES,
  QUESTION_DIFFICULTIES,
};
