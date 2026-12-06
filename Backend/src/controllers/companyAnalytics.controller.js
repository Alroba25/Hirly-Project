const { getCompanyDashboardAnalytics } = require('../services/companyAnalytics.service');

const getDashboard = async (req, res, next) => {
  try {
    const analytics = await getCompanyDashboardAnalytics(req.user._id);

    res.status(200).json({
      status: 'success',
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
};
