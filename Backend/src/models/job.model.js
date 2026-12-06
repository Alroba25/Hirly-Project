const mongoose = require('mongoose');
const { EXPERIENCE_RANGES } = require('./candidateProfile.model');

const EMPLOYMENT_TYPES = Object.freeze([
  'full-time',
  'part-time',
  'contract',
  'internship',
  'freelance',
]);

const WORK_MODES = Object.freeze(['on-site', 'remote', 'hybrid']);

const JOB_STATUSES = Object.freeze({
  DRAFT: 'draft',
  PUBLISHED: 'published',
  CLOSED: 'closed',
});

const ALLOWED_JOB_STATUSES = Object.freeze(Object.values(JOB_STATUSES));

const sanitizeJobOutput = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const locationSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [100, 'City must not exceed 100 characters'],
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
      maxlength: [100, 'Country must not exceed 100 characters'],
    },
  },
  { _id: false }
);

const salarySchema = new mongoose.Schema(
  {
    min: {
      type: Number,
      required: [true, 'Minimum salary is required'],
      min: [0, 'Minimum salary cannot be negative'],
    },
    max: {
      type: Number,
      required: [true, 'Maximum salary is required'],
      min: [0, 'Maximum salary cannot be negative'],
    },
    currency: {
      type: String,
      required: [true, 'Salary currency is required'],
      trim: true,
      match: [/^[A-Z]{3}$/, 'Currency must be a 3-letter uppercase ISO code'],
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CompanyProfile',
      required: [true, 'Company profile reference is required'],
      immutable: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator user reference is required'],
      immutable: true,
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [2, 'Job title must be at least 2 characters'],
      maxlength: [120, 'Job title must not exceed 120 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      minlength: [2, 'Department must be at least 2 characters'],
      maxlength: [80, 'Department must not exceed 80 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [10000, 'Job description must not exceed 10000 characters'],
      default: null,
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    requirements: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    employmentType: {
      type: String,
      required: [true, 'Employment type is required'],
      enum: {
        values: EMPLOYMENT_TYPES,
        message: `Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}`,
      },
    },
    workMode: {
      type: String,
      required: [true, 'Work mode is required'],
      enum: {
        values: WORK_MODES,
        message: `Work mode must be one of: ${WORK_MODES.join(', ')}`,
      },
    },
    location: {
      type: locationSchema,
      default: null,
    },
    experienceRange: {
      type: String,
      enum: {
        values: EXPERIENCE_RANGES,
        message: `Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}`,
      },
      default: null,
    },
    salary: {
      type: salarySchema,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ALLOWED_JOB_STATUSES,
        message: `Job status must be one of: ${ALLOWED_JOB_STATUSES.join(', ')}`,
      },
      default: JOB_STATUSES.DRAFT,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    applicationDeadline: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeJobOutput },
    toObject: { transform: sanitizeJobOutput },
  }
);

jobSchema.index({ company: 1, status: 1, createdAt: -1 });
jobSchema.index({ status: 1, publishedAt: -1 });
jobSchema.index({ status: 1, applicationDeadline: 1, publishedAt: -1 });

const Job = mongoose.model('Job', jobSchema);

module.exports = {
  Job,
  EMPLOYMENT_TYPES,
  WORK_MODES,
  JOB_STATUSES,
  ALLOWED_JOB_STATUSES,
  EXPERIENCE_RANGES,
};
