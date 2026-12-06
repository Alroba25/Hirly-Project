const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const { validateJobIdParam } = require('../validators/job.validator');
const { validatePublicJobsQuery } = require('../validators/publicJob.validator');
const { validateApplyToJob } = require('../validators/application.validator');
const { list, getById, getCompanyLogo } = require('../controllers/publicJob.controller');
const { apply } = require('../controllers/application.controller');

const router = express.Router();

router.get('/', validatePublicJobsQuery, list);
router.get('/companies/:companyId/logo', getCompanyLogo);
router.get('/:jobId', validateJobIdParam, getById);
router.post(
  '/:jobId/apply',
  authenticate,
  authorize(USER_ROLES.CANDIDATE),
  validateJobIdParam,
  validateApplyToJob,
  apply
);

module.exports = router;
