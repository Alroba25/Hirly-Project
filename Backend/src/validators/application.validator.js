const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const { ALLOWED_APPLICATION_STATUSES } = require('../models/application.model');

const validateApplicationIdParam = (req, res, next) => {
  const { applicationId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    return next(new AppError('Invalid application ID format.', 400));
  }
  return next();
};

const validateApplyToJob = (req, res, next) => {
  const body = req.body || {};
  let coverNote = null;

  if (body.coverNote !== undefined && body.coverNote !== null && body.coverNote !== '') {
    if (typeof body.coverNote !== 'string') {
      return next(new AppError('Cover note must be a string.', 400));
    }
    const trimmed = body.coverNote.trim();
    if (trimmed.length > 2000) {
      return next(new AppError('Cover note must not exceed 2000 characters.', 400));
    }
    coverNote = trimmed || null;
  }

  req.validatedBody = { coverNote };
  return next();
};

const validateCandidateApplicationsQuery = (req, res, next) => {
  const query = req.query || {};
  const errors = [];

  let status = null;
  if (query.status !== undefined && query.status !== '') {
    const normalized = String(query.status).trim().toLowerCase();
    if (!ALLOWED_APPLICATION_STATUSES.includes(normalized)) {
      errors.push(`Status filter must be one of: ${ALLOWED_APPLICATION_STATUSES.join(', ')}.`);
    } else {
      status = normalized;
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

  req.validatedQuery = { status, page, limit };
  return next();
};

const validateCompanyApplicationsQuery = (req, res, next) => {
  const query = req.query || {};
  const errors = [];

  let jobId = null;
  if (query.jobId !== undefined && query.jobId !== '') {
    const raw = String(query.jobId).trim();
    if (!mongoose.Types.ObjectId.isValid(raw)) {
      errors.push('Invalid jobId filter format.');
    } else {
      jobId = raw;
    }
  }

  let status = null;
  if (query.status !== undefined && query.status !== '') {
    const normalized = String(query.status).trim().toLowerCase();
    if (!ALLOWED_APPLICATION_STATUSES.includes(normalized)) {
      errors.push(`Status filter must be one of: ${ALLOWED_APPLICATION_STATUSES.join(', ')}.`);
    } else {
      status = normalized;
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

  req.validatedQuery = { jobId, status, page, limit };
  return next();
};

const validateUpdateApplicationStatus = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const status = typeof body.status === 'string' ? body.status.trim().toLowerCase() : '';
  if (!status) {
    errors.push('Target status is required.');
  } else if (!ALLOWED_APPLICATION_STATUSES.includes(status)) {
    errors.push(`Status must be one of: ${ALLOWED_APPLICATION_STATUSES.join(', ')}.`);
  }

  let note = null;
  if (body.note !== undefined && body.note !== null && body.note !== '') {
    if (typeof body.note !== 'string') {
      errors.push('Note must be a string.');
    } else {
      const trimmed = body.note.trim();
      if (trimmed.length > 500) {
        errors.push('Note must not exceed 500 characters.');
      } else {
        note = trimmed || null;
      }
    }
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedBody = { status, note };
  return next();
};

module.exports = {
  validateApplicationIdParam,
  validateApplyToJob,
  validateCandidateApplicationsQuery,
  validateCompanyApplicationsQuery,
  validateUpdateApplicationStatus,
};
