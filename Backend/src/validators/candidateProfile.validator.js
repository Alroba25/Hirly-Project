const AppError = require('../utils/AppError');
const { EXPERIENCE_RANGES } = require('../models/candidateProfile.model');

const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

const isValidPhone = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!PHONE_CHAR_REGEX.test(trimmed)) return false;
  const digitCount = trimmed.replace(/\D/g, '').length;
  return digitCount >= 7 && digitCount <= 15;
};

const parseUrl = (value, { requireHttps = false, allowedHostSuffix = null } = {}) => {
  try {
    const url = new URL(value);
    const validProtocol = requireHttps
      ? url.protocol === 'https:'
      : url.protocol === 'http:' || url.protocol === 'https:';

    if (!validProtocol) return null;

    if (allowedHostSuffix) {
      const host = url.hostname.toLowerCase();
      if (host !== allowedHostSuffix && !host.endsWith(`.${allowedHostSuffix}`)) {
        return null;
      }
    }

    return url.toString();
  } catch {
    return null;
  }
};

const normalizeSkills = (rawSkills) => {
  if (!Array.isArray(rawSkills)) return null;

  const seen = new Set();
  const normalized = [];

  for (const item of rawSkills) {
    if (typeof item !== 'string') return null;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 50) return null;

    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(trimmed);
    }
  }

  if (normalized.length < 1 || normalized.length > 50) return null;
  return normalized;
};

const validateCreateProfile = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const phoneNumber = typeof body.phoneNumber === 'string' ? body.phoneNumber.trim() : '';
  const location = body.location && typeof body.location === 'object' ? body.location : null;
  const city = location && typeof location.city === 'string' ? location.city.trim() : '';
  const country = location && typeof location.country === 'string' ? location.country.trim() : '';
  const primaryJobTitle = typeof body.primaryJobTitle === 'string' ? body.primaryJobTitle.trim() : '';
  const experienceRange = typeof body.experienceRange === 'string' ? body.experienceRange.trim() : '';

  if (!phoneNumber) {
    errors.push('Phone number is required.');
  } else if (!isValidPhone(phoneNumber)) {
    errors.push('Please provide a valid phone number.');
  }

  if (!city) {
    errors.push('Location city is required.');
  } else if (city.length > 100) {
    errors.push('Location city must not exceed 100 characters.');
  }

  if (!country) {
    errors.push('Location country is required.');
  } else if (country.length > 100) {
    errors.push('Location country must not exceed 100 characters.');
  }

  if (!primaryJobTitle) {
    errors.push('Primary job title is required.');
  } else if (primaryJobTitle.length < 2 || primaryJobTitle.length > 120) {
    errors.push('Primary job title must be between 2 and 120 characters.');
  }

  if (!experienceRange) {
    errors.push('Experience range is required.');
  } else if (!EXPERIENCE_RANGES.includes(experienceRange)) {
    errors.push(`Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}.`);
  }

  const skills = normalizeSkills(body.skills);
  if (!skills) {
    errors.push('Skills must be a non-empty array of 1 to 50 valid strings (max 50 chars each).');
  }

  let linkedinUrl = null;
  if (body.linkedinUrl !== undefined && body.linkedinUrl !== null && body.linkedinUrl !== '') {
    if (typeof body.linkedinUrl !== 'string') {
      errors.push('LinkedIn URL must be a valid string.');
    } else {
      const parsed = parseUrl(body.linkedinUrl.trim(), {
        requireHttps: true,
        allowedHostSuffix: 'linkedin.com',
      });
      if (!parsed) {
        errors.push('LinkedIn URL must be a valid https://linkedin.com URL.');
      } else {
        linkedinUrl = parsed;
      }
    }
  }

  let websiteUrl = null;
  if (body.websiteUrl !== undefined && body.websiteUrl !== null && body.websiteUrl !== '') {
    if (typeof body.websiteUrl !== 'string') {
      errors.push('Website URL must be a valid string.');
    } else {
      const parsed = parseUrl(body.websiteUrl.trim());
      if (!parsed) {
        errors.push('Website URL must be a valid http:// or https:// URL.');
      } else {
        websiteUrl = parsed;
      }
    }
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedBody = {
    phoneNumber,
    location: { city, country },
    primaryJobTitle,
    experienceRange,
    skills,
    linkedinUrl,
    websiteUrl,
  };

  return next();
};

const validateUpdateProfile = (req, res, next) => {
  const body = req.body || {};
  const errors = [];
  const updates = {};

  if (body.phoneNumber !== undefined) {
    const phoneNumber = typeof body.phoneNumber === 'string' ? body.phoneNumber.trim() : '';
    if (!phoneNumber || !isValidPhone(phoneNumber)) {
      errors.push('Please provide a valid phone number.');
    } else {
      updates.phoneNumber = phoneNumber;
    }
  }

  if (body.location !== undefined) {
    if (!body.location || typeof body.location !== 'object' || Array.isArray(body.location)) {
      errors.push('Location must be an object containing city and/or country.');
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

  if (body.primaryJobTitle !== undefined) {
    const title = typeof body.primaryJobTitle === 'string' ? body.primaryJobTitle.trim() : '';
    if (title.length < 2 || title.length > 120) {
      errors.push('Primary job title must be between 2 and 120 characters.');
    } else {
      updates.primaryJobTitle = title;
    }
  }

  if (body.experienceRange !== undefined) {
    const range = typeof body.experienceRange === 'string' ? body.experienceRange.trim() : '';
    if (!EXPERIENCE_RANGES.includes(range)) {
      errors.push(`Experience range must be one of: ${EXPERIENCE_RANGES.join(', ')}.`);
    } else {
      updates.experienceRange = range;
    }
  }

  if (body.skills !== undefined) {
    const skills = normalizeSkills(body.skills);
    if (!skills) {
      errors.push('Skills must be a non-empty array of 1 to 50 valid strings (max 50 chars each).');
    } else {
      updates.skills = skills;
    }
  }

  if (body.linkedinUrl !== undefined) {
    if (body.linkedinUrl === null || body.linkedinUrl === '') {
      updates.linkedinUrl = null;
    } else if (typeof body.linkedinUrl !== 'string') {
      errors.push('LinkedIn URL must be a valid string.');
    } else {
      const parsed = parseUrl(body.linkedinUrl.trim(), {
        requireHttps: true,
        allowedHostSuffix: 'linkedin.com',
      });
      if (!parsed) {
        errors.push('LinkedIn URL must be a valid https://linkedin.com URL.');
      } else {
        updates.linkedinUrl = parsed;
      }
    }
  }

  if (body.websiteUrl !== undefined) {
    if (body.websiteUrl === null || body.websiteUrl === '') {
      updates.websiteUrl = null;
    } else if (typeof body.websiteUrl !== 'string') {
      errors.push('Website URL must be a valid string.');
    } else {
      const parsed = parseUrl(body.websiteUrl.trim());
      if (!parsed) {
        errors.push('Website URL must be a valid http:// or https:// URL.');
      } else {
        updates.websiteUrl = parsed;
      }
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

module.exports = { validateCreateProfile, validateUpdateProfile };
