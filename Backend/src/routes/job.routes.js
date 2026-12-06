const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const {
  validateJobIdParam,
  validateCreateJob,
  validateUpdateJob,
  validateListJobsQuery,
} = require('../validators/job.validator');
const {
  create,
  list,
  getById,
  update,
  publish,
  close,
  reopen,
} = require('../controllers/job.controller');

const router = express.Router();

// All company job management endpoints require an authenticated company user.
router.use(authenticate, authorize(USER_ROLES.COMPANY));

router.post('/', validateCreateJob, create);
router.get('/', validateListJobsQuery, list);
router.get('/:jobId', validateJobIdParam, getById);
router.patch('/:jobId', validateJobIdParam, validateUpdateJob, update);
router.post('/:jobId/publish', validateJobIdParam, publish);
router.post('/:jobId/close', validateJobIdParam, close);
router.post('/:jobId/reopen', validateJobIdParam, reopen);

module.exports = router;
