const bcrypt = require('bcryptjs');
const { User } = require('../models/user.model');
const AppError = require('../utils/AppError');
const { signAuthToken } = require('../utils/jwt');

// Precomputed dummy hash (12 rounds) used to equalize timing when a user is not found.
const DUMMY_PASSWORD_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu6tZ1N0M6Q5fY0mU8m0k3H9R6F9oM6m2';

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email, password, or account type.';

const registerUser = async ({ fullName, email, password, role }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail }).lean();
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({
    fullName,
    email: normalizedEmail,
    password,
    role,
  });

  const token = signAuthToken(user);

  return {
    user: user.toJSON(),
    token,
  };
};

const loginUser = async ({ email, password, role }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  const isPasswordValid = user
    ? await user.comparePassword(password)
    : await bcrypt.compare(password, DUMMY_PASSWORD_HASH);

  if (!user || !isPasswordValid || user.role !== role) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403);
  }

  const token = signAuthToken(user);

  return {
    user: user.toJSON(),
    token,
  };
};

module.exports = { registerUser, loginUser };
