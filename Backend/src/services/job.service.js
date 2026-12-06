const {
  Job,
  JOB_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_MODES,
  EXPERIENCE_RANGES,
} = require('../models/job.model');
const { CompanyProfile } = require('../models/companyProfile.model');
const AppError = require('../utils/AppError');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const resolveCompanyProfileId = async (userId) => {
  const companyProfile = await CompanyProfile.findOne({ user: userId }).select('_id').lean();
  if (!companyProfile) {
    throw new AppError('Create your company profile before managing job positions.', 400);
  }
  return companyProfile._id;
};

const getPublishReadinessErrors = (job, { validateDeadline = true } = {}) => {
  const errors = [];

  if (!job.title || !job.title.trim()) {
    errors.push('Job title is required for published jobs.');
  }
  if (!job.department || !job.department.trim()) {
    errors.push('Department is required for published jobs.');
  }
  if (!job.description || !job.description.trim()) {
    errors.push('Job description is required for published jobs.');
  }
  if (!job.employmentType || !EMPLOYMENT_TYPES.includes(job.employmentType)) {
    errors.push('Valid employment type is required for published jobs.');
  }
  if (!job.workMode || !WORK_MODES.includes(job.workMode)) {
    errors.push('Valid work mode is required for published jobs.');
  }
  if (!job.experienceRange || !EXPERIENCE_RANGES.includes(job.experienceRange)) {
    errors.push('Experience range is required for published jobs.');
  }
  if (!Array.isArray(job.skills) || job.skills.length < 1) {
    errors.push('At least one skill is required for published jobs.');
  }
  if (job.workMode !== 'remote') {
    const hasCity = typeof job.location?.city === 'string' && job.location.city.trim().length > 0;
    const hasCountry = typeof job.location?.country === 'string' && job.location.country.trim().length > 0;
    if (!hasCity || !hasCountry) {
      errors.push('Location city and country are required for non-remote published jobs.');
    }
  }
  if (validateDeadline && job.applicationDeadline !== null && job.applicationDeadline !== undefined) {
    const deadline = new Date(job.applicationDeadline);
    if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
      errors.push('Application deadline must be a valid future date.');
    }
  }

  return errors;
};

const createJob = async (userId, payload) => {
  const companyId = await resolveCompanyProfileId(userId);

  const job = await Job.create({
    company: companyId,
    createdBy: userId,
    title: payload.title,
    department: payload.department,
    description: payload.description,
    responsibilities: payload.responsibilities,
    requirements: payload.requirements,
    skills: payload.skills,
    employmentType: payload.employmentType,
    workMode: payload.workMode,
    location: payload.location,
    experienceRange: payload.experienceRange,
    salary: payload.salary,
    applicationDeadline: payload.applicationDeadline,
    status: JOB_STATUSES.DRAFT,
    publishedAt: null,
    closedAt: null,
  });

  return job.toJSON();
};

const listCompanyJobs = async (userId, { status, department, search, page, limit }) => {
  const companyId = await resolveCompanyProfileId(userId);

  const filter = { company: companyId };
  if (status) {
    filter.status = status;
  }
  if (department) {
    filter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  }
  if (search) {
    filter.title = new RegExp(escapeRegex(search), 'i');
  }

  const skip = (page - 1) * limit;

  const [jobs, total, statusCounts] = await Promise.all([
    Job.find(filter).select('-__v').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Job.countDocuments(filter),
    Job.aggregate([
      { $match: { company: companyId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  let activePositions = 0;
  let draftPositions = 0;
  let closedPositions = 0;
  for (const row of statusCounts) {
    if (row._id === JOB_STATUSES.PUBLISHED) activePositions = row.count;
    else if (row._id === JOB_STATUSES.DRAFT) draftPositions = row.count;
    else if (row._id === JOB_STATUSES.CLOSED) closedPositions = row.count;
  }

  return {
    jobs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
    summary: {
      activePositions,
      draftPositions,
      closedPositions,
    },
  };
};

const getCompanyJobById = async (userId, jobId) => {
  const companyId = await resolveCompanyProfileId(userId);

  const job = await Job.findOne({ _id: jobId, company: companyId }).select('-__v').lean();
  if (!job) {
    throw new AppError('Job position not found.', 404);
  }

  return job;
};

const updateCompanyJob = async (userId, jobId, updates) => {
  const companyId = await resolveCompanyProfileId(userId);

  const job = await Job.findOne({ _id: jobId, company: companyId });
  if (!job) {
    throw new AppError('Job position not found.', 404);
  }

  if (job.status === JOB_STATUSES.CLOSED) {
    throw new AppError('Closed jobs cannot be edited. Reopen the job before making changes.', 409);
  }

  if (updates.title !== undefined) job.title = updates.title;
  if (updates.department !== undefined) job.department = updates.department;
  if (updates.description !== undefined) job.description = updates.description;
  if (updates.responsibilities !== undefined) job.responsibilities = updates.responsibilities;
  if (updates.requirements !== undefined) job.requirements = updates.requirements;
  if (updates.skills !== undefined) job.skills = updates.skills;
  if (updates.employmentType !== undefined) job.employmentType = updates.employmentType;
  if (updates.workMode !== undefined) job.workMode = updates.workMode;
  if (updates.experienceRange !== undefined) job.experienceRange = updates.experienceRange;
  if (updates.salary !== undefined) job.salary = updates.salary;
  if (updates.applicationDeadline !== undefined) job.applicationDeadline = updates.applicationDeadline;

  if (updates.location !== undefined) {
    if (updates.location === null) {
      job.location = null;
    } else if (job.location) {
      if (updates.location.city !== undefined) job.location.city = updates.location.city;
      if (updates.location.country !== undefined) job.location.country = updates.location.country;
    } else {
      if (!updates.location.city || !updates.location.country) {
        throw new AppError('Both location city and country are required when setting location.', 400);
      }
      job.location = {
        city: updates.location.city,
        country: updates.location.country,
      };
    }
  }

  if (job.status === JOB_STATUSES.PUBLISHED) {
    const publishErrors = getPublishReadinessErrors(job, { validateDeadline: false });
    if (publishErrors.length > 0) {
      throw new AppError(publishErrors.join(' '), 400);
    }
  }

  await job.save();
  return job.toJSON();
};

const publishCompanyJob = async (userId, jobId) => {
  const companyId = await resolveCompanyProfileId(userId);

  const job = await Job.findOne({ _id: jobId, company: companyId }).lean();
  if (!job) {
    throw new AppError('Job position not found.', 404);
  }

  if (job.status !== JOB_STATUSES.DRAFT) {
    throw new AppError(`Only draft jobs can be published. Current status: ${job.status}.`, 409);
  }

  const publishErrors = getPublishReadinessErrors(job, { validateDeadline: true });
  if (publishErrors.length > 0) {
    throw new AppError(publishErrors.join(' '), 400);
  }

  const updated = await Job.findOneAndUpdate(
    { _id: jobId, company: companyId, status: JOB_STATUSES.DRAFT },
    {
      $set: {
        status: JOB_STATUSES.PUBLISHED,
        publishedAt: new Date(),
        closedAt: null,
      },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    throw new AppError('Job status changed concurrently. Please refresh and try again.', 409);
  }

  return updated.toJSON();
};

const closeCompanyJob = async (userId, jobId) => {
  const companyId = await resolveCompanyProfileId(userId);

  const job = await Job.findOne({ _id: jobId, company: companyId }).lean();
  if (!job) {
    throw new AppError('Job position not found.', 404);
  }

  if (job.status !== JOB_STATUSES.PUBLISHED) {
    throw new AppError(`Only published jobs can be closed. Current status: ${job.status}.`, 409);
  }

  const updated = await Job.findOneAndUpdate(
    { _id: jobId, company: companyId, status: JOB_STATUSES.PUBLISHED },
    {
      $set: {
        status: JOB_STATUSES.CLOSED,
        closedAt: new Date(),
      },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    throw new AppError('Job status changed concurrently. Please refresh and try again.', 409);
  }

  return updated.toJSON();
};

const reopenCompanyJob = async (userId, jobId) => {
  const companyId = await resolveCompanyProfileId(userId);

  const job = await Job.findOne({ _id: jobId, company: companyId }).lean();
  if (!job) {
    throw new AppError('Job position not found.', 404);
  }

  if (job.status !== JOB_STATUSES.CLOSED) {
    throw new AppError(`Only closed jobs can be reopened. Current status: ${job.status}.`, 409);
  }

  const publishErrors = getPublishReadinessErrors(job, { validateDeadline: true });
  if (publishErrors.length > 0) {
    throw new AppError(publishErrors.join(' '), 400);
  }

  const nextFields = {
    status: JOB_STATUSES.PUBLISHED,
    closedAt: null,
  };
  if (!job.publishedAt) {
    nextFields.publishedAt = new Date();
  }

  const updated = await Job.findOneAndUpdate(
    { _id: jobId, company: companyId, status: JOB_STATUSES.CLOSED },
    { $set: nextFields },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    throw new AppError('Job status changed concurrently. Please refresh and try again.', 409);
  }

  return updated.toJSON();
};

module.exports = {
  resolveCompanyProfileId,
  getPublishReadinessErrors,
  createJob,
  listCompanyJobs,
  getCompanyJobById,
  updateCompanyJob,
  publishCompanyJob,
  closeCompanyJob,
  reopenCompanyJob,
};
