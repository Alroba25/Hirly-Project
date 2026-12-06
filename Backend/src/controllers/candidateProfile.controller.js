const {
  createProfile,
  getProfileByUserId,
  updateProfile,
  uploadProfileCv,
  getProfileCvDownload,
} = require('../services/candidateProfile.service');

const createCandidateProfile = async (req, res) => {
  const profile = await createProfile(req.user._id, req.validatedBody);

  res.status(201).json({
    status: 'success',
    message: 'Candidate profile created successfully.',
    data: { profile },
  });
};

const getCandidateProfile = async (req, res) => {
  const profile = await getProfileByUserId(req.user._id);

  res.status(200).json({
    status: 'success',
    data: { profile },
  });
};

const updateCandidateProfile = async (req, res) => {
  const profile = await updateProfile(req.user._id, req.validatedBody);

  res.status(200).json({
    status: 'success',
    message: 'Candidate profile updated successfully.',
    data: { profile },
  });
};

const uploadCandidateCv = async (req, res) => {
  const profile = await uploadProfileCv(req.user._id, req.validatedCv);

  res.status(200).json({
    status: 'success',
    message: 'CV uploaded successfully.',
    data: { profile },
  });
};

const downloadCandidateCv = async (req, res, next) => {
  const { stream, originalName, mimeType, sizeBytes } = await getProfileCvDownload(req.user._id);
  const safeFilename = encodeURIComponent(originalName);

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', sizeBytes);
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeFilename}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');

  res.on('close', () => {
    if (!stream.destroyed) stream.destroy();
  });
  stream.on('error', (err) => next(err));
  stream.pipe(res);
};

module.exports = {
  createCandidateProfile,
  getCandidateProfile,
  updateCandidateProfile,
  uploadCandidateCv,
  downloadCandidateCv,
};
