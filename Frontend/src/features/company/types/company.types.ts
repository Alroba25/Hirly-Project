import type { ApplicationStatus } from "@/features/applications/types/application.types";
import type { ExperienceRange } from "@/features/candidate/types/candidate-profile.types";
import type { InterviewQuestionItem } from "@/features/interviews/types/interview.types";
import type {
  EmploymentType,
  JobLocation,
  PaginationInfo,
  WorkMode,
} from "@/features/jobs/types/job.types";

export const COMPANY_SIZES = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
] as const;

export type CompanySize = (typeof COMPANY_SIZES)[number];

export const COMPANY_SIZE_OPTIONS: ReadonlyArray<{ value: CompanySize; label: string }> = [
  { value: "1-10", label: "1–10 employees" },
  { value: "11-50", label: "11–50 employees" },
  { value: "51-200", label: "51–200 employees" },
  { value: "201-500", label: "201–500 employees" },
  { value: "501-1000", label: "501–1,000 employees" },
  { value: "1000+", label: "1,000+ employees" },
];

export const LOGO_ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;
export const LOGO_ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const LOGO_MAX_SIZE_MB = 2;
export const LOGO_MAX_SIZE_BYTES = LOGO_MAX_SIZE_MB * 1024 * 1024;

export interface CompanyLogo {
  originalName: string;
  storageProvider: "local" | "s3" | "cloudinary";
  mimeType: "image/png" | "image/jpeg" | "image/webp";
  sizeBytes: number;
  uploadedAt: string;
}

export interface CompanyProfile {
  _id: string;
  user: string;
  companyName: string;
  industry: string;
  companySize: CompanySize;
  location: JobLocation;
  description: string | null;
  websiteUrl: string | null;
  linkedinUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  logo: CompanyLogo | null;
  isProfileComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCompanyProfilePayload {
  companyName: string;
  industry: string;
  companySize: CompanySize;
  location: JobLocation;
  description?: string | null;
  websiteUrl?: string | null;
  linkedinUrl?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
}

export type UpdateCompanyProfilePayload = Partial<CreateCompanyProfilePayload>;

export const JOB_STATUSES = ["draft", "published", "closed"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
};

export interface CompanyJobSalary {
  min: number;
  max: number;
  currency: string;
  isVisible: boolean;
}

export interface CompanyJob {
  _id: string;
  company: string;
  createdBy: string;
  title: string;
  department: string;
  description: string | null;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  employmentType: EmploymentType;
  workMode: WorkMode;
  location: JobLocation | null;
  experienceRange: ExperienceRange | null;
  salary: CompanyJobSalary | null;
  status: JobStatus;
  publishedAt: string | null;
  closedAt: string | null;
  applicationDeadline: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyJobsQueryParams {
  status?: JobStatus | "";
  department?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface CompanyJobsSummary {
  activePositions: number;
  draftPositions: number;
  closedPositions: number;
}

export interface CompanyJobsListData {
  jobs: CompanyJob[];
  pagination: PaginationInfo;
  summary: CompanyJobsSummary;
}

export interface CreateCompanyJobPayload {
  title: string;
  department: string;
  description?: string | null;
  responsibilities?: string[];
  requirements?: string[];
  skills?: string[];
  employmentType: EmploymentType;
  workMode: WorkMode;
  location?: JobLocation | null;
  experienceRange?: ExperienceRange | null;
  salary?: CompanyJobSalary | null;
  applicationDeadline?: string | null;
}

export type UpdateCompanyJobPayload = Partial<CreateCompanyJobPayload>;

export interface CompanyAnalyticsOverview {
  totalApplications: number;
  applicationsThisMonth: number;
  activePublishedJobs: number;
  draftJobs: number;
  closedJobs: number;
}

export interface CompanyAnalyticsTrendPoint {
  date: string;
  count: number;
}

export interface CompanyJobPerformanceItem {
  jobId: string;
  title: string;
  status: JobStatus;
  applicationCount: number;
}

export interface CompanyAiScreeningSummary {
  completed: number;
  pendingOrProcessing: number;
  pending: number;
  processing: number;
  failed: number;
  averageOverallScore: number | null;
}

export interface CompanyDashboardAnalytics {
  overview: CompanyAnalyticsOverview;
  pipeline: Record<ApplicationStatus, number>;
  applicationsTrend: CompanyAnalyticsTrendPoint[];
  jobPerformance: CompanyJobPerformanceItem[];
  aiScreening: CompanyAiScreeningSummary;
}

export interface CompanyApplicationJobSummary {
  _id: string;
  title: string;
  department: string;
  status: JobStatus;
  employmentType: EmploymentType;
  workMode: WorkMode;
}

export interface CompanyStatusHistoryEntry {
  status: ApplicationStatus;
  changedBy?: string;
  changedAt: string;
  note?: string | null;
}

export const COMPANY_STATUS_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  applied: ["under_review", "shortlisted", "rejected"],
  under_review: ["video_screening", "shortlisted", "interview_scheduled", "rejected"],
  video_screening: ["shortlisted", "interview_scheduled", "rejected"],
  shortlisted: ["interview_scheduled", "offered", "rejected"],
  interview_scheduled: ["shortlisted", "offered", "hired", "rejected"],
  offered: ["hired", "rejected"],
  hired: [],
  rejected: [],
  withdrawn: [],
};

export interface CompanyApplication {
  _id: string;
  job: CompanyApplicationJobSummary | string;
  company: string;
  candidateUser: string;
  candidateProfile: string;
  status: ApplicationStatus;
  coverNote: string | null;
  statusHistory?: CompanyStatusHistoryEntry[];
  candidateSnapshot: {
    fullName: string;
    email: string;
    phoneNumber: string;
    location: JobLocation;
    primaryJobTitle: string;
    experienceRange: ExperienceRange;
    skills: string[];
    linkedinUrl: string | null;
    websiteUrl: string | null;
    cv: {
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      uploadedAt: string;
    };
  };
  appliedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyApplicationsListData {
  applications: CompanyApplication[];
  pagination: PaginationInfo;
}

export interface CompanyQuestionSet {
  _id: string;
  application: string;
  job: string;
  company: string;
  candidateUser: string;
  questions: InterviewQuestionItem[];
  generationMeta: {
    provider: string;
    model: string;
    questionCount: number;
    generatedBy: string;
    generatedAt: string;
    cvSnapshotName: string | null;
  };
  createdAt: string;
  updatedAt: string;
}

export const SCREENING_RECOMMENDATIONS = [
  "strong_match",
  "good_match",
  "partial_match",
  "weak_match",
  "insufficient_data",
] as const;

export type ScreeningRecommendation = (typeof SCREENING_RECOMMENDATIONS)[number];

export const SCREENING_RECOMMENDATION_LABELS: Record<ScreeningRecommendation, string> = {
  strong_match: "Strong Match",
  good_match: "Good Match",
  partial_match: "Partial Match",
  weak_match: "Weak Match",
  insufficient_data: "Insufficient Data",
};

export interface ScreeningQuestionEvaluation {
  questionId: string | null;
  order: number;
  questionText: string;
  focusSkill: string | null;
  answered: boolean;
  answerTranscript: string;
  startSeconds: number | null;
  endSeconds: number | null;
  relevanceScore: number;
  completenessScore: number;
  clarityScore: number;
  overallQuestionScore: number;
  demonstratedSkills: string[];
  strengths: string[];
  weaknesses: string[];
  evidenceQuotes: string[];
  feedback: string;
}

export interface ScreeningSummary {
  overallScore: number;
  jobFitScore: number;
  recommendation: ScreeningRecommendation;
  demonstratedSkills: string[];
  missingOrWeakSkills: string[];
  strengths: string[];
  weaknesses: string[];
  jobAlignmentSummary: string;
  overallExplanation: string;
}

export interface AiScreeningRecord {
  _id: string;
  application: string;
  microInterview: string;
  questionSet: string;
  job: string;
  company: string;
  candidateUser: string;
  status: "pending" | "processing" | "completed" | "failed";
  attempts: number;
  maxAttempts: number;
  nextRunAt: string | null;
  lastError: string | null;
  fullTranscript: string | null;
  questionEvaluations: ScreeningQuestionEvaluation[];
  summary: ScreeningSummary | null;
  screeningMeta: {
    provider: string | null;
    transcriptionModel: string | null;
    evaluationModel: string | null;
    triggeredBy: string;
    startedAt: string | null;
    completedAt: string | null;
    processingDurationMs: number | null;
  };
  createdAt: string;
  updatedAt: string;
}
