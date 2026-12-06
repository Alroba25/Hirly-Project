const { Job, JOB_STATUSES } = require('../models/job.model');
const AppError = require('../utils/AppError');

const PUBLIC_COMPANY_FIELDS =
  'companyName industry companySize location description websiteUrl linkedinUrl logo';

const SORT_MAP = {
  newest: { publishedAt: -1, createdAt: -1 },
  oldest: { publishedAt: 1, createdAt: 1 },
  deadline: { applicationDeadline: 1, publishedAt: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const serializePublicJob = (jobDoc) => {
  const raw = typeof jobDoc.toJSON === 'function' ? jobDoc.toJSON() : { ...jobDoc };

  const publicCompany =
    raw.company && typeof raw.company === 'object' && raw.company.companyName !== undefined
      ? {
          _id: raw.company._id,
          companyName: raw.company.companyName,
          industry: raw.company.industry,
          companySize: raw.company.companySize,
          location: raw.company.location || null,
          description: raw.company.description || null,
          websiteUrl: raw.company.websiteUrl || null,
          linkedinUrl: raw.company.linkedinUrl || null,
          hasLogo: Boolean(
            raw.company.logo && (raw.company.logo.originalName || raw.company.logo.storageKey)
          ),
          logoUpdatedAt: raw.company.logo?.uploadedAt || null,
        }
      : raw.company;

  const publicSalary =
    raw.salary && raw.salary.isVisible !== false
      ? {
          min: raw.salary.min,
          max: raw.salary.max,
          currency: raw.salary.currency,
        }
      : null;

  return {
    _id: raw._id,
    title: raw.title,
    department: raw.department,
    description: raw.description,
    responsibilities: raw.responsibilities || [],
    requirements: raw.requirements || [],
    skills: raw.skills || [],
    employmentType: raw.employmentType,
    workMode: raw.workMode,
    location: raw.location || null,
    experienceRange: raw.experienceRange || null,
    salary: publicSalary,
    status: raw.status,
    publishedAt: raw.publishedAt || null,
    applicationDeadline: raw.applicationDeadline || null,
    company: publicCompany,
  };
};

const listPublicJobs = async ({
  search,
  department,
  employmentType,
  workMode,
  experienceRange,
  city,
  country,
  sort,
  page,
  limit,
}) => {
  const filter = { status: JOB_STATUSES.PUBLISHED };

  if (department) {
    filter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
  }
  if (employmentType) {
    filter.employmentType = employmentType;
  }
  if (workMode) {
    filter.workMode = workMode;
  }
  if (experienceRange) {
    filter.experienceRange = experienceRange;
  }
  if (city) {
    filter['location.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i');
  }
  if (country) {
    filter['location.country'] = new RegExp(`^${escapeRegex(country)}$`, 'i');
  }
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { skills: pattern }];
  }

  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;
  const skip = (page - 1) * limit;

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('company', PUBLIC_COMPANY_FIELDS)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit)
      .lean(),
    Job.countDocuments(filter),
  ]);

  return {
    jobs: jobs.map(serializePublicJob),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getPublicJobById = async (jobId) => {
  const job = await Job.findOne({
    _id: jobId,
    status: JOB_STATUSES.PUBLISHED,
  })
    .populate('company', PUBLIC_COMPANY_FIELDS)
    .lean();

  if (!job) {
    throw new AppError('Published job position not found.', 404);
  }

  return serializePublicJob(job);
};

module.exports = {
  PUBLIC_COMPANY_FIELDS,
  serializePublicJob,
  listPublicJobs,
  getPublicJobById,
};
