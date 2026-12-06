const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const { getDashboard } = require('../controllers/companyAnalytics.controller');

const router = express.Router();

// All company analytics endpoints require an authenticated company owner.
router.use(authenticate, authorize(USER_ROLES.COMPANY));

router.get('/dashboard', getDashboard);

module.exports = router;
