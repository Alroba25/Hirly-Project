const jwt = require('jsonwebtoken');
const env = require('../config/env');

const DURATION_UNITS_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

const parseDurationToMs = (duration) => {
  if (typeof duration === 'number' && Number.isFinite(duration) && duration > 0) {
    return duration * 1000;
  }

  const match = String(duration).trim().match(/^(\d+)([smhd])$/i);
  if (!match) {
    throw new Error('Invalid JWT_EXPIRES_IN format. Use values like "15m", "24h", or "7d".');
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  return amount * DURATION_UNITS_MS[unit];
};

const signAuthToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN,
    }
  );

const verifyAuthToken = (token) =>
  jwt.verify(token, env.JWT_SECRET, {
    algorithms: ['HS256'],
  });

const getBaseCookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.COOKIE_SAME_SITE,
  path: '/',
});

const setAuthCookie = (res, token) => {
  res.cookie(env.COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge: parseDurationToMs(env.JWT_EXPIRES_IN),
  });
};

const clearAuthCookie = (res) => {
  res.clearCookie(env.COOKIE_NAME, getBaseCookieOptions());
};

module.exports = {
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
};
