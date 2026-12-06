const {
  createJob,
  listCompanyJobs,
  getCompanyJobById,
  updateCompanyJob,
  publishCompanyJob,
  closeCompanyJob,
  reopenCompanyJob,
} = require('../services/job.service');

const create = async (req, res) => {
  const job = await createJob(req.user._id, req.validatedBody);

  res.status(201).json({
    status: 'success',
    message: 'Job draft created successfully.',
    data: { job },
  });
};

const list = async (req, res) => {
  const result = await listCompanyJobs(req.user._id, req.validatedQuery);

  res.status(200).json({
    status: 'success',
    data: result,
  });
};

const getById = async (req, res) => {
  const job = await getCompanyJobById(req.user._id, req.params.jobId);

  res.status(200).json({
    status: 'success',
    data: { job },
  });
};

const update = async (req, res) => {
  const job = await updateCompanyJob(req.user._id, req.params.jobId, req.validatedBody);

  res.status(200).json({
    status: 'success',
    message: 'Job position updated successfully.',
    data: { job },
  });
};

const publish = async (req, res) => {
  const job = await publishCompanyJob(req.user._id, req.params.jobId);

  res.status(200).json({
    status: 'success',
    message: 'Job position published successfully.',
    data: { job },
  });
};

const close = async (req, res) => {
  const job = await closeCompanyJob(req.user._id, req.params.jobId);

  res.status(200).json({
    status: 'success',
    message: 'Job position closed successfully.',
    data: { job },
  });
};

const reopen = async (req, res) => {
  const job = await reopenCompanyJob(req.user._id, req.params.jobId);

  res.status(200).json({
    status: 'success',
    message: 'Job position reopened successfully.',
    data: { job },
  });
};

module.exports = {
  create,
  list,
  getById,
  update,
  publish,
  close,
  reopen,
};
