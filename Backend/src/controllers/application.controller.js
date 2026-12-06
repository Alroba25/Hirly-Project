const {
  applyToJob,
  listCandidateApplications,
  getCandidateApplicationById,
  listCompanyApplications,
  getCompanyApplicationById,
  updateCompanyApplicationStatus,
  getCompanyApplicationCvDownload,
} = require('../services/application.service');

const apply = async (req, res) => {
  const application = await applyToJob(req.user, req.params.jobId, req.validatedBody);

  res.status(201).json({
    status: 'success',
    message: 'Application submitted successfully.',
    data: { application },
  });
};

const listMyApplications = async (req, res) => {
  const result = await listCandidateApplications(req.user._id, req.validatedQuery);

  res.status(200).json({
    status: 'success',
    data: result,
  });
};

const getMyApplicationById = async (req, res) => {
  const application = await getCandidateApplicationById(req.user._id, req.params.applicationId);

  res.status(200).json({
    status: 'success',
    data: { application },
  });
};

const listCompanyApps = async (req, res) => {
  const result = await listCompanyApplications(req.user._id, req.validatedQuery);

  res.status(200).json({
    status: 'success',
    data: result,
  });
};

const getCompanyAppById = async (req, res) => {
  const application = await getCompanyApplicationById(req.user._id, req.params.applicationId);

  res.status(200).json({
    status: 'success',
    data: { application },
  });
};

const updateCompanyAppStatus = async (req, res) => {
  const application = await updateCompanyApplicationStatus(
    req.user._id,
    req.params.applicationId,
    req.validatedBody
  );

  res.status(200).json({
    status: 'success',
    message: 'Application status updated successfully.',
    data: { application },
  });
};

const downloadCompanyAppCv = async (req, res, next) => {
  const { stream, originalName, mimeType, sizeBytes } = await getCompanyApplicationCvDownload(
    req.user._id,
    req.params.applicationId
  );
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
  apply,
  listMyApplications,
  getMyApplicationById,
  listCompanyApps,
  getCompanyAppById,
  updateCompanyAppStatus,
  downloadCompanyAppCv,
};
