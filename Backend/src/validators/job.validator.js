const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const {
  EMPLOYMENT_TYPES,
  WORK_MODES,
  ALLOWED_JOB_STATUSES,
  EXPERIENCE_RANGES,
} = require('../models/job.model');

const CURRENCY_REGEX = /^[A-Z]{3}$/;

const normalizeStringArray = (raw, { maxItems, maxItemLength, dedupeCaseInsensitive = false }) => {
  if (!Array.isArray(raw)) return null;
  if (raw.length > maxItems) return null;

  const seen = new Set();
  const normalized = [];

  for (const item of raw) {
    if (typeof item !== 'string') return null;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > maxItemLength) return null;

    if (dedupeCaseInsensitive) {
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        normalized.push(trimmed);
      }
    } else {
      normalized.push(trimmed);
    }
  }

  return normalized;
};

const parseSalary = (rawSalary, errors) => {
  if (rawSalary === null) return null;
  if (typeof rawSalary !== 'object' || Array.isArray(rawSalary)) {
    errors.push('Salary must be an object containing min, max, and currency.');
    return undefined;
  }

  const min = rawSalary.min;
  const max = rawSalary.max;
  const currency = typeof rawSalary.currency === 'string' ? rawSalary.currency.trim() : '';
  const isVisible = rawSalary.isVisible === undefined ? true : rawSalary.isVisible;

  const salaryErrors = [];
  if (typeof min !== 'number' || !Number.isFinite(min) || min < 0) {
    salaryErrors.push('Salary min must be a non-negative number.');
  }
  if (typeof max !== 'number' || !Number.isFinite(max) || max < 0) {
    salaryErrors.push('Salary max must be a non-negative number.');
  }
  if (
    typeof min === 'number' &&
    typeof max === 'number' &&
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    max < min
  ) {
    salaryErrors.push('Salary max must be greater than or equal to salary min.');
  }
  if (!CURRENCY_REGEX.test(currency)) {
    salaryErrors.push('Salary currency is required and must be a 3-letter uppercase ISO code (e.g., USD, EGP, EUR).');
  }
  if (typeof isVisible !== 'boolean') {
    salaryErrors.push('Salary isVisible must be a boolean.');
  }

  if (salaryErrors.length > 0) {
    errors.push(...salaryErrors);
    return undefined;
  }

  return { min, max, currency, isVisible };
};

const parseFutureDate = (rawValue, fieldLabel, errors) => {
  if (rawValue === null || rawValue === '') return null;
  const date = new Date(rawValue);
  if (Number.isNaN(date.getTime())) {
    errors.push(`${fieldLabel} must be a valid ISO date.`);
    return undefined;
  }
  if (date.getTime() <= Date.now()) {
    errors.push(`${fieldLabel} must be in the future.`);
    return undefined;
  }
  return date;
};

const validateJobIdParam = (req, res, next) => {
  const { jobId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    return next(new AppError('Invalid job ID format.', 400));
  }
  return next();
};

const validateCreateJob = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const department = typeof body.department === 'string' ? body.department.trim() : '';
  const employmentType = typeof body.employmentType === 'string' ? body.employmentType.trim().toLowerCase() : '';
  const workMode = typeof body.workMode === 'string' ? body.workMode.trim().toLowerCase() : '';

  if (!title) {
    errors.push('Job title is required.');
  } else if (title.length < 2 || title.length > 120) {
    errors.push('Job title must be between 2 and 120 characters.');
  }

  if (!department) {
    errors.push('Department is required.');
  } else if (department.length < 2 || department.length > 80) {
    errors.push('Department must be between 2 and 80 characters.');
  }

  if (!employmentType) {
    errors.push('Employment type is required.');
  } else if (!EMPLOYMENT_TYPES.includes(employmentType)) {
    errors.push(`Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}.`);
  }

  if (!workMode) {
    errors.push('Work mode is required.');
  } else if (!WORK_MODES.includes(workMode)) {
    errors.push(`Work mode must be one of: ${WORK_MODES.join(', ')}.`);
  }

  let description = null;
  if (body.description !== undefined && body.description !== null && body.description !== '') {
    if (typeof body.description !== 'string') {
      errors.push('Job description must be a string.');
    } else {
      const trimmed = body.description.trim();
      if (trimmed.length > 10000) {
        errors.push('Job description must not exceed 10000 characters.');
      } else {
        description = trimmed || null;
      }
    }
  }

  let responsibilities = [];
  if (body.responsibilities !== undefined) {
    const parsed = normalizeStringArray(body.responsibilities, {
      maxItems: 30,
      maxItemLength: 300,
    });
    if (!parsed) {
      errors.push('Responsibilities must be an array of up to 30 non-empty strings (max 300 chars each).');
    } else {
      responsibilities = parsed;
    }
  }

  let requirements = [];
  if (body.requirements !== undefined) {
    const parsed = normalizeStringArray(body.requirements, {
      maxItems: 30,
      maxItemLength: 300,
    });
    if (!parsed) {
      errors.push('Requirements must be an array of up to 30 non-empty strings (max 300 chars each).');
    } else {
      requirements = parsed;
    }
  }

  let skills = [];
  if (body.skills !== undefined) {
    const parsed = normalizeStringArray(body.skills, {
      maxItems: 30,
      maxItemLength: 50,
      dedupeCaseInsensitive: true,
    });
    if (!parsed) {
      errors.push('Skills must be an array of up to 30 non-empty strings (max 50 chars each).');
    } else {
      skills = parsed;
    }
  }

  let location = null;
  if (body.location !== undefined && body.location !== null) {
    if (typeof body.location !== 'object' || Array.isArray(body.location)) {
      errors.push('Location must be an object containing city and country.');
    } else {
      const city = typeof body.location.city === 'string' ? body.location.city.trim() : '';
      const country = typeof body.location.country === 'string' ? body.location.country.trim() : '';
      if (!city || city.length > 100) {
        errors.push('Location city must be between 1 and 100 characters.');
      }
      if (!country || country.length > 100) {
        errors.push('Location country must be between 1 and 100 characters.');
      }
      if (city && country && city.length <= 100 && country.length <= 100) {
        location = { city, country };
      }
    }
  }

  let experienceRange = null;
  if (body.experienceRange !== undefined && body.experienceRange !== null && body.experienceRange !== '') {
    const range = typeof body.experienceRange === 'string' ? body.experienceRange.trim() : '';
    if (!EXPERIENCE_RANGES.includes(range)) {
      errors.push(`Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}.`);
    } else {
      experienceRange = range;
    }
  }

  let salary = null;
  if (body.salary !== undefined) {
    salary = parseSalary(body.salary, errors);
  }

  let applicationDeadline = null;
  if (body.applicationDeadline !== undefined) {
    applicationDeadline = parseFutureDate(body.applicationDeadline, 'Application deadline', errors);
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedBody = {
    title,
    department,
    description,
    responsibilities,
    requirements,
    skills,
    employmentType,
    workMode,
    location,
    experienceRange,
    salary,
    applicationDeadline,
  };

  return next();
};

const validateUpdateJob = (req, res, next) => {
  const body = req.body || {};
  const errors = [];
  const updates = {};

  if (body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 2 || title.length > 120) {
      errors.push('Job title must be between 2 and 120 characters.');
    } else {
      updates.title = title;
    }
  }

  if (body.department !== undefined) {
    const department = typeof body.department === 'string' ? body.department.trim() : '';
    if (department.length < 2 || department.length > 80) {
      errors.push('Department must be between 2 and 80 characters.');
    } else {
      updates.department = department;
    }
  }

  if (body.description !== undefined) {
    if (body.description === null || body.description === '') {
      updates.description = null;
    } else if (typeof body.description !== 'string') {
      errors.push('Job description must be a string.');
    } else {
      const trimmed = body.description.trim();
      if (trimmed.length > 10000) {
        errors.push('Job description must not exceed 10000 characters.');
      } else {
        updates.description = trimmed || null;
      }
    }
  }

  if (body.responsibilities !== undefined) {
    const parsed = normalizeStringArray(body.responsibilities, {
      maxItems: 30,
      maxItemLength: 300,
    });
    if (!parsed) {
      errors.push('Responsibilities must be an array of up to 30 non-empty strings (max 300 chars each).');
    } else {
      updates.responsibilities = parsed;
    }
  }

  if (body.requirements !== undefined) {
    const parsed = normalizeStringArray(body.requirements, {
      maxItems: 30,
      maxItemLength: 300,
    });
    if (!parsed) {
      errors.push('Requirements must be an array of up to 30 non-empty strings (max 300 chars each).');
    } else {
      updates.requirements = parsed;
    }
  }

  if (body.skills !== undefined) {
    const parsed = normalizeStringArray(body.skills, {
      maxItems: 30,
      maxItemLength: 50,
      dedupeCaseInsensitive: true,
    });
    if (!parsed) {
      errors.push('Skills must be an array of up to 30 non-empty strings (max 50 chars each).');
    } else {
      updates.skills = parsed;
    }
  }

  if (body.employmentType !== undefined) {
    const employmentType = typeof body.employmentType === 'string' ? body.employmentType.trim().toLowerCase() : '';
    if (!EMPLOYMENT_TYPES.includes(employmentType)) {
      errors.push(`Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}.`);
    } else {
      updates.employmentType = employmentType;
    }
  }

  if (body.workMode !== undefined) {
    const workMode = typeof body.workMode === 'string' ? body.workMode.trim().toLowerCase() : '';
    if (!WORK_MODES.includes(workMode)) {
      errors.push(`Work mode must be one of: ${WORK_MODES.join(', ')}.`);
    } else {
      updates.workMode = workMode;
    }
  }

  if (body.location !== undefined) {
    if (body.location === null) {
      updates.location = null;
    } else if (typeof body.location !== 'object' || Array.isArray(body.location)) {
      errors.push('Location must be an object containing city and/or country, or null.');
    } else {
      const locationUpdates = {};
      if (body.location.city !== undefined) {
        const city = typeof body.location.city === 'string' ? body.location.city.trim() : '';
        if (!city || city.length > 100) {
          errors.push('Location city must be between 1 and 100 characters.');
        } else {
          locationUpdates.city = city;
        }
      }
      if (body.location.country !== undefined) {
        const country = typeof body.location.country === 'string' ? body.location.country.trim() : '';
        if (!country || country.length > 100) {
          errors.push('Location country must be between 1 and 100 characters.');
        } else {
          locationUpdates.country = country;
        }
      }
      if (Object.keys(locationUpdates).length === 0) {
        errors.push('Location must include at least city or country.');
      } else {
        updates.location = locationUpdates;
      }
    }
  }

  if (body.experienceRange !== undefined) {
    if (body.experienceRange === null || body.experienceRange === '') {
      updates.experienceRange = null;
    } else {
      const range = typeof body.experienceRange === 'string' ? body.experienceRange.trim() : '';
      if (!EXPERIENCE_RANGES.includes(range)) {
        errors.push(`Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}.`);
      } else {
        updates.experienceRange = range;
      }
    }
  }

  if (body.salary !== undefined) {
    const parsedSalary = parseSalary(body.salary, errors);
    if (parsedSalary !== undefined) {
      updates.salary = parsedSalary;
    }
  }

  if (body.applicationDeadline !== undefined) {
    const parsedDeadline = parseFutureDate(body.applicationDeadline, 'Application deadline', errors);
    if (parsedDeadline !== undefined) {
      updates.applicationDeadline = parsedDeadline;
    }
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  if (Object.keys(updates).length === 0) {
    return next(new AppError('Provide at least one valid field to update.', 400));
  }

  req.validatedBody = updates;
  return next();
};

const validateListJobsQuery = (req, res, next) => {
  const query = req.query || {};
  const errors = [];

  let status = null;
  if (query.status !== undefined && query.status !== '') {
    const normalized = String(query.status).trim().toLowerCase();
    if (!ALLOWED_JOB_STATUSES.includes(normalized)) {
      errors.push(`Status filter must be one of: ${ALLOWED_JOB_STATUSES.join(', ')}.`);
    } else {
      status = normalized;
    }
  }

  const department =
    query.department !== undefined && String(query.department).trim()
      ? String(query.department).trim().slice(0, 80)
      : null;

  const search =
    query.search !== undefined && String(query.search).trim()
      ? String(query.search).trim().slice(0, 120)
      : null;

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

  req.validatedQuery = { status, department, search, page, limit };
  return next();
};

module.exports = {
  validateJobIdParam,
  validateCreateJob,
  validateUpdateJob,
  validateListJobsQuery,
};
