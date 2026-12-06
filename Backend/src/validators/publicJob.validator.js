const AppError = require('../utils/AppError');
const {
  EMPLOYMENT_TYPES,
  WORK_MODES,
  EXPERIENCE_RANGES,
} = require('../models/job.model');

const ALLOWED_PUBLIC_SORTS = Object.freeze(['newest', 'oldest', 'deadline']);

const validatePublicJobsQuery = (req, res, next) => {
  const query = req.query || {};
  const errors = [];

  const search =
    query.search !== undefined && String(query.search).trim()
      ? String(query.search).trim().slice(0, 120)
      : null;

  const department =
    query.department !== undefined && String(query.department).trim()
      ? String(query.department).trim().slice(0, 80)
      : null;

  let employmentType = null;
  if (query.employmentType !== undefined && query.employmentType !== '') {
    const normalized = String(query.employmentType).trim().toLowerCase();
    if (!EMPLOYMENT_TYPES.includes(normalized)) {
      errors.push(`Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}.`);
    } else {
      employmentType = normalized;
    }
  }

  let workMode = null;
  if (query.workMode !== undefined && query.workMode !== '') {
    const normalized = String(query.workMode).trim().toLowerCase();
    if (!WORK_MODES.includes(normalized)) {
      errors.push(`Work mode must be one of: ${WORK_MODES.join(', ')}.`);
    } else {
      workMode = normalized;
    }
  }

  let experienceRange = null;
  if (query.experienceRange !== undefined && query.experienceRange !== '') {
    const normalized = String(query.experienceRange).trim();
    if (!EXPERIENCE_RANGES.includes(normalized)) {
      errors.push(`Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}.`);
    } else {
      experienceRange = normalized;
    }
  }

  const city =
    query.city !== undefined && String(query.city).trim()
      ? String(query.city).trim().slice(0, 100)
      : null;

  const country =
    query.country !== undefined && String(query.country).trim()
      ? String(query.country).trim().slice(0, 100)
      : null;

  let sort = 'newest';
  if (query.sort !== undefined && query.sort !== '') {
    const normalized = String(query.sort).trim().toLowerCase();
    if (!ALLOWED_PUBLIC_SORTS.includes(normalized)) {
      errors.push(`Sort must be one of: ${ALLOWED_PUBLIC_SORTS.join(', ')}.`);
    } else {
      sort = normalized;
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

  req.validatedQuery = {
    search,
    department,
    employmentType,
    workMode,
    experienceRange,
    city,
    country,
    sort,
    page,
    limit,
  };

  return next();
};

module.exports = {
  validatePublicJobsQuery,
  ALLOWED_PUBLIC_SORTS,
};
