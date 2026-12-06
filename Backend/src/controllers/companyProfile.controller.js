const {
  createCompanyProfile,
  getCompanyProfileByUserId,
  updateCompanyProfile,
  uploadCompanyLogo,
  getCompanyLogoDownload,
  deleteCompanyLogo,
} = require('../services/companyProfile.service');

const createProfile = async (req, res) => {
  const profile = await createCompanyProfile(req.user._id, req.validatedBody);

  res.status(201).json({
    status: 'success',
    message: 'Company profile created successfully.',
    data: { profile },
  });
};

const getProfile = async (req, res) => {
  const profile = await getCompanyProfileByUserId(req.user._id);

  res.status(200).json({
    status: 'success',
    data: { profile },
  });
};

const updateProfile = async (req, res) => {
  const profile = await updateCompanyProfile(req.user._id, req.validatedBody);

  res.status(200).json({
    status: 'success',
    message: 'Company profile updated successfully.',
    data: { profile },
  });
};

const uploadLogo = async (req, res) => {
  const profile = await uploadCompanyLogo(req.user._id, req.validatedLogo);

  res.status(200).json({
    status: 'success',
    message: 'Company logo uploaded successfully.',
    data: { profile },
  });
};

const downloadLogo = async (req, res, next) => {
  const { stream, originalName, mimeType, sizeBytes } = await getCompanyLogoDownload(req.user._id);
  const safeFilename = encodeURIComponent(originalName);

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', sizeBytes);
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${safeFilename}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'private, no-store');

  res.on('close', () => {
    if (!stream.destroyed) stream.destroy();
  });
  stream.on('error', (err) => next(err));
  stream.pipe(res);
};

const removeLogo = async (req, res) => {
  const profile = await deleteCompanyLogo(req.user._id);

  res.status(200).json({
    status: 'success',
    message: 'Company logo deleted successfully.',
    data: { profile },
  });
};

module.exports = {
  createProfile,
  getProfile,
  updateProfile,
  uploadLogo,
  downloadLogo,
  removeLogo,
};
