const mongoose = require('mongoose');

const COMPANY_SIZES = Object.freeze([
  '1-10',
  '11-50',
  '51-200',
  '201-500',
  '501-1000',
  '1000+',
]);

const LOGO_MIME_TYPES = Object.freeze([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const STORAGE_PROVIDERS = Object.freeze(['local', 's3', 'cloudinary']);

const sanitizeCompanyOutput = (_doc, ret) => {
  delete ret.__v;
  if (ret.logo && typeof ret.logo === 'object') {
    delete ret.logo.storageKey;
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

const logoSchema = new mongoose.Schema(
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
      enum: LOGO_MIME_TYPES,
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

const companyProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
      immutable: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [120, 'Company name must not exceed 120 characters'],
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      trim: true,
      minlength: [2, 'Industry must be at least 2 characters'],
      maxlength: [80, 'Industry must not exceed 80 characters'],
    },
    companySize: {
      type: String,
      required: [true, 'Company size is required'],
      enum: {
        values: COMPANY_SIZES,
        message: `Company size must be one of: ${COMPANY_SIZES.join(', ')}`,
      },
    },
    location: {
      type: locationSchema,
      required: [true, 'Location is required'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description must not exceed 2000 characters'],
      default: null,
    },
    websiteUrl: {
      type: String,
      trim: true,
      default: null,
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: null,
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Contact email is too long'],
      default: null,
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: [20, 'Contact phone must not exceed 20 characters'],
      default: null,
    },
    logo: {
      type: logoSchema,
      default: null,
    },
    isProfileComplete: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeCompanyOutput },
    toObject: { transform: sanitizeCompanyOutput },
  }
);

const CompanyProfile = mongoose.model('CompanyProfile', companyProfileSchema);

module.exports = {
  CompanyProfile,
  COMPANY_SIZES,
  LOGO_MIME_TYPES,
};
