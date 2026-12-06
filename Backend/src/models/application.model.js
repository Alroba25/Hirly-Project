const mongoose = require('mongoose');
const { EXPERIENCE_RANGES, CV_MIME_TYPES } = require('./candidateProfile.model');

const APPLICATION_STATUSES = Object.freeze({
  APPLIED: 'applied',
  UNDER_REVIEW: 'under_review',
  VIDEO_SCREENING: 'video_screening',
  SHORTLISTED: 'shortlisted',
  INTERVIEW_SCHEDULED: 'interview_scheduled',
  OFFERED: 'offered',
  HIRED: 'hired',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
});

const ALLOWED_APPLICATION_STATUSES = Object.freeze(Object.values(APPLICATION_STATUSES));

// Allowed company-driven status transitions (terminal states have empty arrays).
const COMPANY_STATUS_TRANSITIONS = Object.freeze({
  [APPLICATION_STATUSES.APPLIED]: Object.freeze([
    APPLICATION_STATUSES.UNDER_REVIEW,
    APPLICATION_STATUSES.SHORTLISTED,
    APPLICATION_STATUSES.REJECTED,
  ]),
  [APPLICATION_STATUSES.UNDER_REVIEW]: Object.freeze([
    APPLICATION_STATUSES.VIDEO_SCREENING,
    APPLICATION_STATUSES.SHORTLISTED,
    APPLICATION_STATUSES.INTERVIEW_SCHEDULED,
    APPLICATION_STATUSES.REJECTED,
  ]),
  [APPLICATION_STATUSES.VIDEO_SCREENING]: Object.freeze([
    APPLICATION_STATUSES.SHORTLISTED,
    APPLICATION_STATUSES.INTERVIEW_SCHEDULED,
    APPLICATION_STATUSES.REJECTED,
  ]),
  [APPLICATION_STATUSES.SHORTLISTED]: Object.freeze([
    APPLICATION_STATUSES.INTERVIEW_SCHEDULED,
    APPLICATION_STATUSES.OFFERED,
    APPLICATION_STATUSES.REJECTED,
  ]),
  [APPLICATION_STATUSES.INTERVIEW_SCHEDULED]: Object.freeze([
    APPLICATION_STATUSES.SHORTLISTED,
    APPLICATION_STATUSES.OFFERED,
    APPLICATION_STATUSES.HIRED,
    APPLICATION_STATUSES.REJECTED,
  ]),
  [APPLICATION_STATUSES.OFFERED]: Object.freeze([
    APPLICATION_STATUSES.HIRED,
    APPLICATION_STATUSES.REJECTED,
  ]),
  [APPLICATION_STATUSES.HIRED]: Object.freeze([]),
  [APPLICATION_STATUSES.REJECTED]: Object.freeze([]),
  [APPLICATION_STATUSES.WITHDRAWN]: Object.freeze([]),
});

const sanitizeApplicationOutput = (_doc, ret) => {
  delete ret.__v;
  if (ret.candidateSnapshot && ret.candidateSnapshot.cv) {
    delete ret.candidateSnapshot.cv.storageKey;
  }
  return ret;
};

const cvSnapshotSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true },
    storageKey: { type: String, required: true, trim: true },
    storageProvider: { type: String, enum: ['local', 's3', 'cloudinary'], default: 'local' },
    mimeType: { type: String, enum: CV_MIME_TYPES, required: true },
    sizeBytes: { type: Number, required: true, min: 1 },
    uploadedAt: { type: Date, required: true },
  },
  { _id: false }
);

const candidateSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phoneNumber: { type: String, required: true, trim: true },
    location: {
      city: { type: String, required: true, trim: true },
      country: { type: String, required: true, trim: true },
    },
    primaryJobTitle: { type: String, required: true, trim: true },
    experienceRange: { type: String, enum: EXPERIENCE_RANGES, required: true },
    skills: { type: [String], required: true },
    linkedinUrl: { type: String, trim: true, default: null },
    websiteUrl: { type: String, trim: true, default: null },
    cv: { type: cvSnapshotSchema, required: true },
  },
  { _id: false }
);

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ALLOWED_APPLICATION_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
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
    candidateProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CandidateProfile',
      required: [true, 'Candidate profile reference is required'],
      immutable: true,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ALLOWED_APPLICATION_STATUSES,
        message: `Application status must be one of: ${ALLOWED_APPLICATION_STATUSES.join(', ')}`,
      },
      default: APPLICATION_STATUSES.APPLIED,
    },
    coverNote: {
      type: String,
      trim: true,
      maxlength: [2000, 'Cover note must not exceed 2000 characters'],
      default: null,
    },
    candidateSnapshot: {
      type: candidateSnapshotSchema,
      required: true,
      immutable: true,
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    appliedAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeApplicationOutput },
    toObject: { transform: sanitizeApplicationOutput },
  }
);

// Enforces one application per candidate per job even under concurrent requests.
applicationSchema.index({ job: 1, candidateUser: 1 }, { unique: true });
applicationSchema.index({ company: 1, job: 1, status: 1, createdAt: -1 });
applicationSchema.index({ company: 1, status: 1, createdAt: -1 });
applicationSchema.index({ company: 1, createdAt: -1 });
applicationSchema.index({ candidateUser: 1, createdAt: -1 });
applicationSchema.index({ candidateUser: 1, 'candidateSnapshot.cv.storageKey': 1 });

const Application = mongoose.model('Application', applicationSchema);

module.exports = {
  Application,
  APPLICATION_STATUSES,
  ALLOWED_APPLICATION_STATUSES,
  COMPANY_STATUS_TRANSITIONS,
};
