const {
  startScreeningForApplication,
  getCompanyApplicationScreening,
} = require('../services/aiScreening.service');
const { triggerScreeningWorker } = require('../workers/aiScreening.worker');

const startCompanyScreening = async (req, res) => {
  const { screening, statusCode, message, shouldTriggerWorker } =
    await startScreeningForApplication(req.user._id, req.params.applicationId);

  if (shouldTriggerWorker) {
    triggerScreeningWorker();
  }

  res.status(statusCode).json({
    status: 'success',
    message,
    data: { screening },
  });
};

const getCompanyScreening = async (req, res) => {
  const screening = await getCompanyApplicationScreening(
    req.user._id,
    req.params.applicationId
  );

  res.status(200).json({
    status: 'success',
    data: { screening },
  });
};

module.exports = {
  startCompanyScreening,
  getCompanyScreening,
};
