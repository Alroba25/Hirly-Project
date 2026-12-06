const { registerUser, loginUser } = require('../services/auth.service');
const { getProfileCompletionStatus } = require('../services/candidateProfile.service');
const { USER_ROLES } = require('../models/user.model');
const { setAuthCookie, clearAuthCookie } = require('../utils/jwt');

const register = async (req, res) => {
  const { user, token } = await registerUser(req.validatedBody);

  setAuthCookie(res, token);

  res.status(201).json({
    status: 'success',
    message: 'Account created successfully.',
    data: { user },
  });
};

const login = async (req, res) => {
  const { user, token } = await loginUser(req.validatedBody);

  setAuthCookie(res, token);

  res.status(200).json({
    status: 'success',
    message: 'Logged in successfully.',
    data: { user },
  });
};

// MVP logout: clears the HttpOnly cookie. Stateless JWTs remain valid until expiry
// unless a token blocklist or session store is introduced in a later phase.
const logout = (req, res) => {
  clearAuthCookie(res);

  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully.',
  });
};

const getMe = async (req, res) => {
  const safeUser =
    typeof req.user.toJSON === 'function' ? req.user.toJSON() : { ...req.user };
  delete safeUser.password;
  delete safeUser.__v;

  const data = { user: safeUser };

  if (req.user.role === USER_ROLES.CANDIDATE) {
    data.profileCompleted = await getProfileCompletionStatus(req.user._id);
  }

  res.status(200).json({
    status: 'success',
    data,
  });
};

module.exports = { register, login, logout, getMe };
