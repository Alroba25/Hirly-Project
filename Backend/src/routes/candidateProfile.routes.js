const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const { uploadSingleCv, validateCvFileSignature } = require('../middlewares/upload.middleware');
const {
  validateCreateProfile,
  validateUpdateProfile,
} = require('../validators/candidateProfile.validator');
const {
  createCandidateProfile,
  getCandidateProfile,
  updateCandidateProfile,
  uploadCandidateCv,
  downloadCandidateCv,
} = require('../controllers/candidateProfile.controller');

const router = express.Router();

// All candidate profile endpoints require an authenticated candidate user.
router.use(authenticate, authorize(USER_ROLES.CANDIDATE));

router.post('/', validateCreateProfile, createCandidateProfile);
router.get('/', getCandidateProfile);
router.patch('/', validateUpdateProfile, updateCandidateProfile);
router.put('/cv', uploadSingleCv, validateCvFileSignature, uploadCandidateCv);
router.get('/cv', downloadCandidateCv);

module.exports = router;
