const {
  Application,
  APPLICATION_STATUSES,
  COMPANY_STATUS_TRANSITIONS,
} = require('../models/application.model');
const { Job, JOB_STATUSES } = require('../models/job.model');
const { CandidateProfile, CV_MIME_TYPES } = require('../models/candidateProfile.model');
const { resolveCompanyProfileId } = require('./job.service');
const { getCvFileStream } = require('../utils/fileStorage');
const {
  NOTIFICATION_TYPES,
  notifySafely,
  notifyCompanySafely,
} = require('./notification.service');
const AppError = require('../utils/AppError');

const CANDIDATE_JOB_SUMMARY_FIELDS =
  'title department employmentType workMode location status publishedAt applicationDeadline';
const CANDIDATE_COMPANY_SUMMARY_FIELDS = 'companyName industry location';
const COMPANY_JOB_SUMMARY_FIELDS = 'title department status employmentType workMode';

const sanitizeApplicationPlain = (appDoc) => {
  const raw = typeof appDoc.toJSON === 'function' ? appDoc.toJSON() : { ...appDoc };
  delete raw.__v;
  if (raw.candidateSnapshot && raw.candidateSnapshot.cv) {
    const { storageKey, ...safeCv } = raw.candidateSnapshot.cv;
    raw.candidateSnapshot = { ...raw.candidateSnapshot, cv: safeCv };
  }
  return raw;
};

const serializeCandidateApplication = (appDoc) => {
  const raw = sanitizeApplicationPlain(appDoc);

  if (Array.isArray(raw.statusHistory)) {
    raw.statusHistory = raw.statusHistory.map((entry) => ({
      status: entry.status,
      changedAt: entry.changedAt,
    }));
  }

  return raw;
};

const buildCandidateSnapshot = (user, profile) => ({
  fullName: user.fullName,
  email: user.email,
  phoneNumber: profile.phoneNumber,
  location: {
    city: profile.location.city,
    country: profile.location.country,
  },
  primaryJobTitle: profile.primaryJobTitle,
  experienceRange: profile.experienceRange,
  skills: [...profile.skills],
  linkedinUrl: profile.linkedinUrl || null,
  websiteUrl: profile.websiteUrl || null,
  cv: {
    originalName: profile.cv.originalName,
    storageKey: profile.cv.storageKey,
    storageProvider: profile.cv.storageProvider || 'local',
    mimeType: profile.cv.mimeType,
    sizeBytes: profile.cv.sizeBytes,
    uploadedAt: profile.cv.uploadedAt,
  },
});

const applyToJob = async (candidateUser, jobId, { coverNote }) => {
  const profile = await CandidateProfile.findOne({ user: candidateUser._id }).lean();
  if (!profile || !profile.isProfileComplete || !profile.cv || !profile.cv.storageKey) {
    throw new AppError(
      'Complete your candidate profile and upload your CV before applying to jobs.',
      400
    );
  }

  const job = await Job.findById(jobId).lean();
  if (!job || job.status === JOB_STATUSES.DRAFT) {
    throw new AppError('Job position not found.', 404);
  }

  if (job.status !== JOB_STATUSES.PUBLISHED) {
    throw new AppError('This job position is no longer accepting applications.', 400);
  }

  if (job.applicationDeadline && new Date(job.applicationDeadline).getTime() <= Date.now()) {
    throw new AppError('The application deadline for this job has passed.', 400);
  }

  const existing = await Application.findOne({
    job: job._id,
    candidateUser: candidateUser._id,
  }).lean();

  if (existing) {
    throw new AppError('You have already applied to this job position.', 409);
  }

  const appliedAt = new Date();
  const candidateSnapshot = buildCandidateSnapshot(candidateUser, profile);

  try {
    const application = await Application.create({
      job: job._id,
      company: job.company,
      candidateUser: candidateUser._id,
      candidateProfile: profile._id,
      status: APPLICATION_STATUSES.APPLIED,
      coverNote,
      candidateSnapshot,
      statusHistory: [
        {
          status: APPLICATION_STATUSES.APPLIED,
          changedBy: candidateUser._id,
          changedAt: appliedAt,
          note: null,
        },
      ],
      appliedAt,
    });

    await notifyCompanySafely(job.company, {
      type: NOTIFICATION_TYPES.APPLICATION_SUBMITTED,
      title: 'New job application received',
      message: `A new candidate applied for "${job.title}".`,
      metadata: {
        applicationId: application._id,
        jobId: job._id,
      },
      dedupeKey: `application_submitted:${application._id}`,
    });

    return serializeCandidateApplication(application);
  } catch (error) {
    if (error && error.code === 11000) {
      throw new AppError('You have already applied to this job position.', 409);
    }
    throw error;
  }
};

const listCandidateApplications = async (candidateUserId, { status, page, limit }) => {
  const filter = { candidateUser: candidateUserId };
  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('job', CANDIDATE_JOB_SUMMARY_FIELDS)
      .populate('company', CANDIDATE_COMPANY_SUMMARY_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    applications: applications.map(serializeCandidateApplication),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getCandidateApplicationById = async (candidateUserId, applicationId) => {
  const application = await Application.findOne({
    _id: applicationId,
    candidateUser: candidateUserId,
  })
    .populate('job', CANDIDATE_JOB_SUMMARY_FIELDS)
    .populate('company', CANDIDATE_COMPANY_SUMMARY_FIELDS)
    .lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  return serializeCandidateApplication(application);
};

const listCompanyApplications = async (companyUserId, { jobId, status, page, limit }) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const filter = { company: companyId };
  if (jobId) {
    filter.job = jobId;
  }
  if (status) {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    Application.find(filter)
      .populate('job', COMPANY_JOB_SUMMARY_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Application.countDocuments(filter),
  ]);

  return {
    applications: applications.map(sanitizeApplicationPlain),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getCompanyApplicationById = async (companyUserId, applicationId) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const application = await Application.findOne({
    _id: applicationId,
    company: companyId,
  })
    .populate('job', COMPANY_JOB_SUMMARY_FIELDS)
    .lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  return sanitizeApplicationPlain(application);
};

const updateCompanyApplicationStatus = async (
  companyUserId,
  applicationId,
  { status: nextStatus, note }
) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const existing = await Application.findOne({
    _id: applicationId,
    company: companyId,
  }).lean();

  if (!existing) {
    throw new AppError('Application not found.', 404);
  }

  const allowedTargets = COMPANY_STATUS_TRANSITIONS[existing.status] || [];
  if (!allowedTargets.includes(nextStatus)) {
    throw new AppError(
      `Cannot transition application from "${existing.status}" to "${nextStatus}".`,
      409
    );
  }

  const historyEntry = {
    status: nextStatus,
    changedBy: companyUserId,
    changedAt: new Date(),
    note: note || null,
  };

  // Atomic precondition on current status prevents concurrent status overwrites.
  const updated = await Application.findOneAndUpdate(
    { _id: applicationId, company: companyId, status: existing.status },
    {
      $set: { status: nextStatus },
      $push: { statusHistory: historyEntry },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    throw new AppError('Application status changed concurrently. Please refresh and try again.', 409);
  }

  const historyLength = Array.isArray(updated.statusHistory) ? updated.statusHistory.length : 0;
  await notifySafely({
    recipient: updated.candidateUser,
    type: NOTIFICATION_TYPES.APPLICATION_STATUS_CHANGED,
    title: 'Application status updated',
    message: `Your application status was updated to "${nextStatus.replace(/_/g, ' ')}".`,
    metadata: {
      applicationId: updated._id,
      jobId: updated.job,
      status: nextStatus,
    },
    dedupeKey: `application_status_changed:${updated._id}:${nextStatus}:${historyLength}`,
  });

  return updated.toJSON();
};

const getCompanyApplicationCvDownload = async (companyUserId, applicationId) => {
  const companyId = await resolveCompanyProfileId(companyUserId);

  const application = await Application.findOne({
    _id: applicationId,
    company: companyId,
  })
    .select('candidateSnapshot.cv')
    .lean();

  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const cv = application.candidateSnapshot && application.candidateSnapshot.cv;
  if (!cv || !cv.storageKey) {
    throw new AppError('No CV file is attached to this application.', 404);
  }

  if (!CV_MIME_TYPES.includes(cv.mimeType)) {
    throw new AppError('Unsupported CV file type.', 400);
  }

  // Always stream from the immutable application snapshot, never the live CandidateProfile.
  const stream = await getCvFileStream(cv.storageKey);

  return {
    stream,
    originalName: cv.originalName,
    mimeType: cv.mimeType,
    sizeBytes: cv.sizeBytes,
  };
};

module.exports = {
  applyToJob,
  listCandidateApplications,
  getCandidateApplicationById,
  listCompanyApplications,
  getCompanyApplicationById,
  updateCompanyApplicationStatus,
  getCompanyApplicationCvDownload,
};
