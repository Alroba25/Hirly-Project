const mongoose = require('mongoose');
const { CompanyProfile } = require('../models/companyProfile.model');
const { Job, JOB_STATUSES } = require('../models/job.model');
const { Application, ALLOWED_APPLICATION_STATUSES } = require('../models/application.model');
const { AiScreening, SCREENING_STATUSES } = require('../models/aiScreening.model');
const AppError = require('../utils/AppError');

const TREND_DAYS = 30;

const toObjectIdIfValid = (id) => {
  if (id instanceof mongoose.Types.ObjectId) return id;
  if (typeof id === 'string' && mongoose.Types.ObjectId.isValid(id)) {
    return new mongoose.Types.ObjectId(id);
  }
  return id;
};

const formatUtcDateKey = (date) => {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const buildZeroFilledTrend = (now, dailyCountMap) => {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const trend = [];

  for (let offset = TREND_DAYS - 1; offset >= 0; offset -= 1) {
    const dayDate = new Date(todayUtc - offset * 24 * 60 * 60 * 1000);
    const dateKey = formatUtcDateKey(dayDate);
    trend.push({
      date: dateKey,
      count: dailyCountMap.get(dateKey) || 0,
    });
  }

  return trend;
};

const resolveCompanyProfileId = async (userId) => {
  const companyProfile = await CompanyProfile.findOne({ user: userId }).select('_id').lean();
  if (!companyProfile) {
    throw new AppError('Create your company profile before viewing dashboard analytics.', 400);
  }
  return companyProfile._id;
};

const getCompanyDashboardAnalytics = async (userId, { now = new Date() } = {}) => {
  const companyId = await resolveCompanyProfileId(userId);
  const companyMatchId = toObjectIdIfValid(companyId);

  const startOfCurrentMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)
  );
  const trendStartDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (TREND_DAYS - 1), 0, 0, 0, 0)
  );

  const [jobs, applicationAggResult, screeningAggResult] = await Promise.all([
    Job.find({ company: companyMatchId }).select('_id title status').lean(),

    Application.aggregate([
      { $match: { company: companyMatchId } },
      {
        $addFields: {
          effectiveAppliedAt: { $ifNull: ['$appliedAt', '$createdAt'] },
        },
      },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalApplications: { $sum: 1 },
                applicationsThisMonth: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $gte: ['$effectiveAppliedAt', startOfCurrentMonth] },
                          { $lte: ['$effectiveAppliedAt', now] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          pipeline: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
              },
            },
          ],
          dailyTrend: [
            {
              $match: {
                effectiveAppliedAt: { $gte: trendStartDate, $lte: now },
              },
            },
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: '%Y-%m-%d',
                    date: '$effectiveAppliedAt',
                    timezone: 'UTC',
                  },
                },
                count: { $sum: 1 },
              },
            },
          ],
          byJob: [
            {
              $group: {
                _id: '$job',
                count: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),

    AiScreening.aggregate([
      { $match: { company: companyMatchId } },
      {
        $group: {
          _id: null,
          completed: {
            $sum: { $cond: [{ $eq: ['$status', SCREENING_STATUSES.COMPLETED] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', SCREENING_STATUSES.PENDING] }, 1, 0] },
          },
          processing: {
            $sum: { $cond: [{ $eq: ['$status', SCREENING_STATUSES.PROCESSING] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', SCREENING_STATUSES.FAILED] }, 1, 0] },
          },
          scoreSum: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', SCREENING_STATUSES.COMPLETED] },
                    { $isNumber: '$summary.overallScore' },
                  ],
                },
                '$summary.overallScore',
                0,
              ],
            },
          },
          scoredCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', SCREENING_STATUSES.COMPLETED] },
                    { $isNumber: '$summary.overallScore' },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  // 1. Job counts
  let activePublishedJobs = 0;
  let draftJobs = 0;
  let closedJobs = 0;

  for (const job of jobs) {
    if (job.status === JOB_STATUSES.PUBLISHED) activePublishedJobs += 1;
    else if (job.status === JOB_STATUSES.DRAFT) draftJobs += 1;
    else if (job.status === JOB_STATUSES.CLOSED) closedJobs += 1;
  }

  // 2. Application totals, pipeline, trend, and per-job counts
  const appFacet = applicationAggResult[0] || {};
  const totalsRow = (appFacet.totals && appFacet.totals[0]) || {};

  const overview = {
    totalApplications: totalsRow.totalApplications || 0,
    applicationsThisMonth: totalsRow.applicationsThisMonth || 0,
    activePublishedJobs,
    draftJobs,
    closedJobs,
  };

  const pipeline = {};
  for (const status of ALLOWED_APPLICATION_STATUSES) {
    pipeline[status] = 0;
  }
  for (const row of appFacet.pipeline || []) {
    if (row && Object.prototype.hasOwnProperty.call(pipeline, row._id)) {
      pipeline[row._id] = row.count;
    }
  }

  const dailyCountMap = new Map();
  for (const row of appFacet.dailyTrend || []) {
    if (row && typeof row._id === 'string') {
      dailyCountMap.set(row._id, row.count);
    }
  }
  const applicationsTrend = buildZeroFilledTrend(now, dailyCountMap);

  const jobAppCountMap = new Map();
  for (const row of appFacet.byJob || []) {
    if (row && row._id) {
      jobAppCountMap.set(String(row._id), row.count);
    }
  }

  const jobPerformance = jobs
    .map((job) => ({
      jobId: job._id,
      title: job.title,
      status: job.status,
      applicationCount: jobAppCountMap.get(String(job._id)) || 0,
    }))
    .sort((a, b) => {
      if (b.applicationCount !== a.applicationCount) {
        return b.applicationCount - a.applicationCount;
      }
      return String(a.title).localeCompare(String(b.title));
    });

  // 3. AI Screening overview
  const screeningRow = screeningAggResult[0] || {};
  const completed = screeningRow.completed || 0;
  const pending = screeningRow.pending || 0;
  const processing = screeningRow.processing || 0;
  const failed = screeningRow.failed || 0;
  const scoredCount = screeningRow.scoredCount || 0;
  const scoreSum = screeningRow.scoreSum || 0;

  const aiScreening = {
    completed,
    pendingOrProcessing: pending + processing,
    pending,
    processing,
    failed,
    averageOverallScore:
      scoredCount > 0 ? Math.round((scoreSum / scoredCount) * 100) / 100 : null,
  };

  return {
    overview,
    pipeline,
    applicationsTrend,
    jobPerformance,
    aiScreening,
  };
};

module.exports = {
  TREND_DAYS,
  formatUtcDateKey,
  getCompanyDashboardAnalytics,
};
