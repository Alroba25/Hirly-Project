const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const candidateProfileRoutes = require('./candidateProfile.routes');
const candidateApplicationRoutes = require('./candidateApplication.routes');
const companyProfileRoutes = require('./companyProfile.routes');
const jobRoutes = require('./job.routes');
const companyApplicationRoutes = require('./companyApplication.routes');
const companyAnalyticsRoutes = require('./companyAnalytics.routes');
const publicJobRoutes = require('./publicJob.routes');
const notificationRoutes = require('./notification.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/candidate/profile', candidateProfileRoutes);
router.use('/candidate/applications', candidateApplicationRoutes);
router.use('/company/profile', companyProfileRoutes);
router.use('/company/jobs', jobRoutes);
router.use('/company/applications', companyApplicationRoutes);
router.use('/company/analytics', companyAnalyticsRoutes);
router.use('/jobs', publicJobRoutes);
router.use('/notifications', notificationRoutes);
router.use('/', authRoutes);

module.exports = router;
