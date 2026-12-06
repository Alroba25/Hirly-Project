const AppError = require('../utils/AppError');
const { ALLOWED_ROLES } = require('../models/user.model');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HAS_UPPERCASE = /[A-Z]/;
const HAS_LOWERCASE = /[a-z]/;
const HAS_NUMBER = /[0-9]/;

const validateEmailFormat = (email) =>
  typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email);

const validateRegister = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';

  if (!fullName) {
    errors.push('Full name is required.');
  } else if (fullName.length < 2 || fullName.length > 100) {
    errors.push('Full name must be between 2 and 100 characters.');
  }

  if (!email) {
    errors.push('Email address is required.');
  } else if (!validateEmailFormat(email)) {
    errors.push('Please provide a valid email address.');
  }

  if (!password) {
    errors.push('Password is required.');
  } else {
    if (password.length < 12) {
      errors.push('Password must be at least 12 characters long.');
    }
    if (password.length > 128) {
      errors.push('Password must not exceed 128 characters.');
    }
    if (!HAS_UPPERCASE.test(password)) {
      errors.push('Password must contain at least one uppercase letter.');
    }
    if (!HAS_LOWERCASE.test(password)) {
      errors.push('Password must contain at least one lowercase letter.');
    }
    if (!HAS_NUMBER.test(password)) {
      errors.push('Password must contain at least one number.');
    }
  }

  if (!role) {
    errors.push('Account type (role) is required.');
  } else if (!ALLOWED_ROLES.includes(role)) {
    errors.push(`Account type must be one of: ${ALLOWED_ROLES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedBody = { fullName, email, password, role };
  return next();
};

const validateLogin = (req, res, next) => {
  const body = req.body || {};
  const errors = [];

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : '';

  if (!email) {
    errors.push('Email address is required.');
  } else if (!validateEmailFormat(email)) {
    errors.push('Please provide a valid email address.');
  }

  if (!password) {
    errors.push('Password is required.');
  }

  if (!role) {
    errors.push('Account type (role) is required.');
  } else if (!ALLOWED_ROLES.includes(role)) {
    errors.push(`Account type must be one of: ${ALLOWED_ROLES.join(', ')}.`);
  }

  if (errors.length > 0) {
    return next(new AppError(errors.join(' '), 400));
  }

  req.validatedBody = { email, password, role };
  return next();
};

module.exports = { validateRegister, validateLogin };
