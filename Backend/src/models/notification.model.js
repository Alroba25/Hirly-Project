const mongoose = require('mongoose');

const NOTIFICATION_TYPES = Object.freeze({
  APPLICATION_SUBMITTED: 'application_submitted',
  APPLICATION_STATUS_CHANGED: 'application_status_changed',
  INTERVIEW_QUESTIONS_READY: 'interview_questions_ready',
  MICRO_INTERVIEW_SUBMITTED: 'micro_interview_submitted',
  AI_SCREENING_COMPLETED: 'ai_screening_completed',
  AI_SCREENING_FAILED: 'ai_screening_failed',
});

const ALLOWED_NOTIFICATION_TYPES = Object.freeze(Object.values(NOTIFICATION_TYPES));

const sanitizeNotificationOutput = (_doc, ret) => {
  delete ret.__v;
  delete ret.dedupeKey;
  return ret;
};

const notificationMetadataSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      default: null,
    },
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      default: null,
    },
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MicroInterview',
      default: null,
    },
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AiScreening',
      default: null,
    },
    status: {
      type: String,
      trim: true,
      maxlength: 60,
      default: null,
    },
  },
  { _id: false }
);

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient user is required'],
      immutable: true,
    },
    type: {
      type: String,
      required: [true, 'Notification type is required'],
      enum: ALLOWED_NOTIFICATION_TYPES,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [160, 'Notification title must not exceed 160 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [500, 'Notification message must not exceed 500 characters'],
    },
    metadata: {
      type: notificationMetadataSchema,
      default: () => ({}),
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
      default: null,
    },
    dedupeKey: {
      type: String,
      trim: true,
      select: false,
      default: undefined,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeNotificationOutput },
    toObject: { transform: sanitizeNotificationOutput },
  }
);

notificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = {
  Notification,
  NOTIFICATION_TYPES,
  ALLOWED_NOTIFICATION_TYPES,
};
