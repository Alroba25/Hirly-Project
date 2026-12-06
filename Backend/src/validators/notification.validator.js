const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const validateNotificationIdParam = (req, res, next) => {
  const { notificationId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    return next(new AppError('Invalid notification ID format.', 400));
  }
  return next();
};

const validateListNotificationsQuery = (req, res, next) => {
  const query = req.query || {};
  const errors = [];

  let isRead = null;
  if (query.isRead !== undefined && query.isRead !== '') {
    const normalized = String(query.isRead).trim().toLowerCase();
    if (normalized === 'true') {
      isRead = true;
    } else if (normalized === 'false') {
      isRead = false;
    } else {
      errors.push('isRead filter must be either true or false.');
    }
  }

  const page = query.page !== undefined ? Number(query.page) : 1;
  if (!Number.isInteger(page) || page < 1) {
    errors.push('Page must be a positive integer.');
  }

  const limit = query.limit !== undefined ? Number(query.limit) : 10;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    errors.push('Limit must be an integer between 1 and 50.');
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedQuery = { isRead, page, limit };
  return next();
};

module.exports = {
  validateNotificationIdParam,
  validateListNotificationsQuery,
};
