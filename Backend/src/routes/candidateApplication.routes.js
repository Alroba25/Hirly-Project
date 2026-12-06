const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const { videoUploadRateLimiter } = require('../middlewares/rateLimiter.middleware');
const {
  uploadSingleVideo,
  validateVideoFileSignature,
} = require('../middlewares/upload.middleware');
const {
  validateApplicationIdParam,
  validateCandidateApplicationsQuery,
} = require('../validators/application.validator');
const {
  listMyApplications,
  getMyApplicationById,
} = require('../controllers/application.controller');
const { getCandidateQuestions } = require('../controllers/interviewQuestion.controller');
const {
  startCandidateInterview,
  getCandidateInterview,
  uploadCandidateInterviewVideo,
  streamCandidateInterviewVideo,
} = require('../controllers/microInterview.controller');

const router = express.Router();

router.use(authenticate, authorize(USER_ROLES.CANDIDATE));

router.get('/', validateCandidateApplicationsQuery, listMyApplications);
router.get('/:applicationId', validateApplicationIdParam, getMyApplicationById);
router.get('/:applicationId/questions', validateApplicationIdParam, getCandidateQuestions);
router.post('/:applicationId/interview/start', validateApplicationIdParam, startCandidateInterview);
router.get('/:applicationId/interview', validateApplicationIdParam, getCandidateInterview);
router.post(
  '/:applicationId/interview/video',
  videoUploadRateLimiter,
  validateApplicationIdParam,
  uploadSingleVideo,
  validateVideoFileSignature,
  uploadCandidateInterviewVideo
);
router.get('/:applicationId/interview/video', validateApplicationIdParam, streamCandidateInterviewVideo);

module.exports = router;
