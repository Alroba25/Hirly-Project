const env = require('../config/env');
const { User } = require('../models/user.model');
const AppError = require('../utils/AppError');
const { verifyAuthToken } = require('../utils/jwt');

const authenticate = async (req, res, next) => {
  const token = req.cookies && req.cookies[env.COOKIE_NAME];

  if (!token) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  const decoded = verifyAuthToken(token);
  if (!decoded || !decoded.sub) {
    return next(new AppError('Invalid authentication token. Please log in again.', 401));
  }

  // Always load the fresh user record from MongoDB instead of trusting token claims alone.
  const user = await User.findById(decoded.sub)
    .select('_id fullName email role isActive emailVerified createdAt updatedAt')
    .lean();

  if (!user) {
    return next(new AppError('The account associated with this session no longer exists.', 401));
  }

  if (!user.isActive) {
    return next(new AppError('Your account has been deactivated.', 403));
  }

  req.user = user;
  return next();
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }

  return next();
};

module.exports = { authenticate, authorize };
