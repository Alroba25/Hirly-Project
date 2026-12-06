const AppError = require('../utils/AppError');
const { COMPANY_SIZES } = require('../models/companyProfile.model');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHAR_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

const isValidEmail = (value) =>
  typeof value === 'string' && value.length <= 254 && EMAIL_REGEX.test(value);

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

const validateCreateCompanyProfile = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
  const industry = typeof body.industry === 'string' ? body.industry.trim() : '';
  const companySize = typeof body.companySize === 'string' ? body.companySize.trim() : '';
  const location = body.location && typeof body.location === 'object' ? body.location : null;
  const city = location && typeof location.city === 'string' ? location.city.trim() : '';
  const country = location && typeof location.country === 'string' ? location.country.trim() : '';

  if (!companyName) {
    errors.push('Company name is required.');
  } else if (companyName.length < 2 || companyName.length > 120) {
    errors.push('Company name must be between 2 and 120 characters.');
  }

  if (!industry) {
    errors.push('Industry is required.');
  } else if (industry.length < 2 || industry.length > 80) {
    errors.push('Industry must be between 2 and 80 characters.');
  }

  if (!companySize) {
    errors.push('Company size is required.');
  } else if (!COMPANY_SIZES.includes(companySize)) {
    errors.push(`Company size must be one of: ${COMPANY_SIZES.join(', ')}.`);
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

  let description = null;
  if (body.description !== undefined && body.description !== null && body.description !== '') {
    if (typeof body.description !== 'string') {
      errors.push('Description must be a string.');
    } else {
      const trimmed = body.description.trim();
      if (trimmed.length > 2000) {
        errors.push('Description must not exceed 2000 characters.');
      } else {
        description = trimmed || null;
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

  let contactEmail = null;
  if (body.contactEmail !== undefined && body.contactEmail !== null && body.contactEmail !== '') {
    if (typeof body.contactEmail !== 'string') {
      errors.push('Contact email must be a valid string.');
    } else {
      const normalized = body.contactEmail.trim().toLowerCase();
      if (!isValidEmail(normalized)) {
        errors.push('Please provide a valid contact email address.');
      } else {
        contactEmail = normalized;
      }
    }
  }

  let contactPhone = null;
  if (body.contactPhone !== undefined && body.contactPhone !== null && body.contactPhone !== '') {
    if (typeof body.contactPhone !== 'string' || !isValidPhone(body.contactPhone)) {
      errors.push('Please provide a valid contact phone number.');
    } else {
      contactPhone = body.contactPhone.trim();
    }
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedBody = {
    companyName,
    industry,
    companySize,
    location: { city, country },
    description,
    websiteUrl,
    linkedinUrl,
    contactEmail,
    contactPhone,
  };

  return next();
};

const validateUpdateCompanyProfile = (req, res, next) => {
  const body = req.body || {};
  const errors = [];
  const updates = {};

  if (body.companyName !== undefined) {
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim() : '';
    if (companyName.length < 2 || companyName.length > 120) {
      errors.push('Company name must be between 2 and 120 characters.');
    } else {
      updates.companyName = companyName;
    }
  }

  if (body.industry !== undefined) {
    const industry = typeof body.industry === 'string' ? body.industry.trim() : '';
    if (industry.length < 2 || industry.length > 80) {
      errors.push('Industry must be between 2 and 80 characters.');
    } else {
      updates.industry = industry;
    }
  }

  if (body.companySize !== undefined) {
    const companySize = typeof body.companySize === 'string' ? body.companySize.trim() : '';
    if (!COMPANY_SIZES.includes(companySize)) {
      errors.push(`Company size must be one of: ${COMPANY_SIZES.join(', ')}.`);
    } else {
      updates.companySize = companySize;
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

  if (body.description !== undefined) {
    if (body.description === null || body.description === '') {
      updates.description = null;
    } else if (typeof body.description !== 'string') {
      errors.push('Description must be a string.');
    } else {
      const trimmed = body.description.trim();
      if (trimmed.length > 2000) {
        errors.push('Description must not exceed 2000 characters.');
      } else {
        updates.description = trimmed || null;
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

  if (body.contactEmail !== undefined) {
    if (body.contactEmail === null || body.contactEmail === '') {
      updates.contactEmail = null;
    } else if (typeof body.contactEmail !== 'string') {
      errors.push('Contact email must be a valid string.');
    } else {
      const normalized = body.contactEmail.trim().toLowerCase();
      if (!isValidEmail(normalized)) {
        errors.push('Please provide a valid contact email address.');
      } else {
        updates.contactEmail = normalized;
      }
    }
  }

  if (body.contactPhone !== undefined) {
    if (body.contactPhone === null || body.contactPhone === '') {
      updates.contactPhone = null;
    } else if (typeof body.contactPhone !== 'string' || !isValidPhone(body.contactPhone)) {
      errors.push('Please provide a valid contact phone number.');
    } else {
      updates.contactPhone = body.contactPhone.trim();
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

module.exports = {
  validateCreateCompanyProfile,
  validateUpdateCompanyProfile,
};
