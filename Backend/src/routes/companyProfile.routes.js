const express = require('express');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { USER_ROLES } = require('../models/user.model');
const { uploadSingleLogo, validateLogoFileSignature } = require('../middlewares/upload.middleware');
const {
  validateCreateCompanyProfile,
  validateUpdateCompanyProfile,
} = require('../validators/companyProfile.validator');
const {
  createProfile,
  getProfile,
  updateProfile,
  uploadLogo,
  downloadLogo,
  removeLogo,
} = require('../controllers/companyProfile.controller');

const router = express.Router();

// All company management endpoints require an authenticated company user.
router.use(authenticate, authorize(USER_ROLES.COMPANY));

router.post('/', validateCreateCompanyProfile, createProfile);
router.get('/', getProfile);
router.patch('/', validateUpdateCompanyProfile, updateProfile);
router.put('/logo', uploadSingleLogo, validateLogoFileSignature, uploadLogo);
router.get('/logo', downloadLogo);
router.delete('/logo', removeLogo);

module.exports = router;
