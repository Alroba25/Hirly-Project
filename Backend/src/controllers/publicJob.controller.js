const {
  listPublicJobs,
  getPublicJobById,
} = require('../services/publicJob.service');
const { getPublicCompanyLogoDownload } = require('../services/companyProfile.service');

const list = async (req, res) => {
  const result = await listPublicJobs(req.validatedQuery);

  res.status(200).json({
    status: 'success',
    data: result,
  });
};

const getById = async (req, res) => {
  const job = await getPublicJobById(req.params.jobId);

  res.status(200).json({
    status: 'success',
    data: { job },
  });
};

const getCompanyLogo = async (req, res, next) => {
  const { stream, originalName, mimeType, sizeBytes } = await getPublicCompanyLogoDownload(
    req.params.companyId
  );
  const safeFilename = encodeURIComponent(originalName);

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', sizeBytes);
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${safeFilename}`);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', 'public, max-age=300');

  res.on('close', () => {
    if (!stream.destroyed) stream.destroy();
  });
  stream.on('error', (err) => next(err));
  stream.pipe(res);
};

module.exports = { list, getById, getCompanyLogo };
