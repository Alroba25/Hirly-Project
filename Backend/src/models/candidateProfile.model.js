const mongoose = require('mongoose');

const EXPERIENCE_RANGES = Object.freeze([
  '0-1',
  '1-2',
  '2-3',
  '3-5',
  '5-7',
  '7-10',
  '10+',
]);

const CV_MIME_TYPES = Object.freeze([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const STORAGE_PROVIDERS = Object.freeze(['local', 's3', 'cloudinary']);
const PARSE_STATUSES = Object.freeze(['pending', 'processing', 'completed', 'failed']);

const sanitizeProfileOutput = (_doc, ret) => {
  delete ret.__v;
  if (ret.cv && typeof ret.cv === 'object') {
    delete ret.cv.storageKey;
  }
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

const cvSchema = new mongoose.Schema(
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
      enum: STORAGE_PROVIDERS,
      default: 'local',
    },
    mimeType: {
      type: String,
      enum: CV_MIME_TYPES,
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
    parseStatus: {
      type: String,
      enum: PARSE_STATUSES,
      default: 'pending',
    },
  },
  { _id: false }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
      immutable: true,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: [20, 'Phone number must not exceed 20 characters'],
    },
    location: {
      type: locationSchema,
      required: [true, 'Location is required'],
    },
    primaryJobTitle: {
      type: String,
      required: [true, 'Primary job title is required'],
      trim: true,
      minlength: [2, 'Primary job title must be at least 2 characters'],
      maxlength: [120, 'Primary job title must not exceed 120 characters'],
    },
    experienceRange: {
      type: String,
      required: [true, 'Experience range is required'],
      enum: {
        values: EXPERIENCE_RANGES,
        message: `Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}`,
      },
    },
    skills: {
      type: [String],
      required: [true, 'At least one skill is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1 && arr.length <= 50,
        message: 'Skills must contain between 1 and 50 items',
      },
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: null,
    },
    websiteUrl: {
      type: String,
      trim: true,
      default: null,
    },
    cv: {
      type: cvSchema,
      default: null,
    },
    isProfileComplete: {
      type: Boolean,
      default: false,
    },
    profileCompletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeProfileOutput },
    toObject: { transform: sanitizeProfileOutput },
  }
);

const CandidateProfile = mongoose.model('CandidateProfile', candidateProfileSchema);

module.exports = {
  CandidateProfile,
  EXPERIENCE_RANGES,
  CV_MIME_TYPES,
};
