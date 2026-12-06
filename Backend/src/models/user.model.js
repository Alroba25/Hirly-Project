const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const USER_ROLES = Object.freeze({
  COMPANY: 'company',
  CANDIDATE: 'candidate',
});

const ALLOWED_ROLES = Object.values(USER_ROLES);
const SALT_ROUNDS = 12;

const sanitizeOutput = (_doc, ret) => {
  delete ret.password;
  delete ret.__v;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name must not exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email address is too long'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      required: [true, 'Account type is required'],
      enum: {
        values: ALLOWED_ROLES,
        message: 'Account type must be either company or candidate',
      },
      immutable: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeOutput },
    toObject: { transform: sanitizeOutput },
  }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = { User, USER_ROLES, ALLOWED_ROLES };
