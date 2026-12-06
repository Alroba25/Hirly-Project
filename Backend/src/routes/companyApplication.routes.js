const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const { aiRateLimiter } = require('../middlewares/rateLimiter.middleware');
const {
  validateApplicationIdParam,
  validateCompanyApplicationsQuery,
  validateUpdateApplicationStatus,
} = require('../validators/application.validator');
const { validateGenerateQuestions } = require('../validators/interviewQuestion.validator');
const {
  listCompanyApps,
  getCompanyAppById,
  updateCompanyAppStatus,
  downloadCompanyAppCv,
} = require('../controllers/application.controller');
const {
  generateCompanyQuestions,
  getCompanyQuestions,
} = require('../controllers/interviewQuestion.controller');
const {
  getCompanyInterview,
  streamCompanyInterviewVideo,
} = require('../controllers/microInterview.controller');
const {
  startCompanyScreening,
  getCompanyScreening,
} = require('../controllers/aiScreening.controller');

const router = express.Router();

// All company application management endpoints require an authenticated company user.
router.use(authenticate, authorize(USER_ROLES.COMPANY));

router.get('/', validateCompanyApplicationsQuery, listCompanyApps);
router.get('/:applicationId', validateApplicationIdParam, getCompanyAppById);
router.get('/:applicationId/cv', validateApplicationIdParam, downloadCompanyAppCv);
router.post(
  '/:applicationId/questions/generate',
  aiRateLimiter,
  validateApplicationIdParam,
  validateGenerateQuestions,
  generateCompanyQuestions
);
router.get('/:applicationId/questions', validateApplicationIdParam, getCompanyQuestions);
router.get('/:applicationId/interview', validateApplicationIdParam, getCompanyInterview);
router.get('/:applicationId/interview/video', validateApplicationIdParam, streamCompanyInterviewVideo);
router.post(
  '/:applicationId/screening/start',
  aiRateLimiter,
  validateApplicationIdParam,
  startCompanyScreening
);
router.get('/:applicationId/screening', validateApplicationIdParam, getCompanyScreening);
router.patch(
  '/:applicationId/status',
  validateApplicationIdParam,
  validateUpdateApplicationStatus,
  updateCompanyAppStatus
);

module.exports = router;
