import type { ExperienceRange } from "@/features/candidate/types/candidate-profile.types";
import type { EmploymentType, JobLocation, PaginationInfo, WorkMode } from "@/features/jobs/types/job.types";

export const APPLICATION_STATUSES = [
  "applied",
  "under_review",
  "video_screening",
  "shortlisted",
  "interview_scheduled",
  "offered",
  "hired",
  "rejected",
  "withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: "Applied",
  under_review: "Under Review",
  video_screening: "Video Screening",
  shortlisted: "Shortlisted",
  interview_scheduled: "Interview Scheduled",
  offered: "Offered",
  hired: "Hired",
  rejected: "Rejected",
  withdrawn: "Withdrawn",
};

export interface CandidateApplicationJobSummary {
  _id: string;
  title: string;
  department: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  location: JobLocation | null;
  status: "published" | "draft" | "closed";
  publishedAt: string | null;
  applicationDeadline: string | null;
}

export interface CandidateApplicationCompanySummary {
  _id: string;
  companyName: string;
  industry?: string | null;
  location?: JobLocation | null;
}

export interface CandidateStatusHistoryEntry {
  status: ApplicationStatus;
  changedAt: string;
}

export interface CandidateSnapshotCv {
  originalName: string;
  storageProvider: "local" | "s3" | "cloudinary";
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface CandidateSnapshot {
  fullName: string;
  email: string;
  phoneNumber: string;
  location: JobLocation;
  primaryJobTitle: string;
  experienceRange: ExperienceRange;
  skills: string[];
  linkedinUrl: string | null;
  websiteUrl: string | null;
  cv: CandidateSnapshotCv;
}

export interface CandidateApplication {
  _id: string;
  job: CandidateApplicationJobSummary | string;
  company: CandidateApplicationCompanySummary | string;
  candidateUser: string;
  candidateProfile: string;
  status: ApplicationStatus;
  coverNote: string | null;
  candidateSnapshot: CandidateSnapshot;
  statusHistory: CandidateStatusHistoryEntry[];
  appliedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CandidateApplicationsQueryParams {
  status?: ApplicationStatus | "";
  page?: number;
  limit?: number;
}

export interface CandidateApplicationsListData {
  applications: CandidateApplication[];
  pagination: PaginationInfo;
}

export interface CandidateApplicationDetailData {
  application: CandidateApplication;
}

export function getApplicationJob(
  application: CandidateApplication,
): CandidateApplicationJobSummary | null {
  return typeof application.job === "object" && application.job !== null ? application.job : null;
}

export function getApplicationCompany(
  application: CandidateApplication,
): CandidateApplicationCompanySummary | null {
  return typeof application.company === "object" && application.company !== null
    ? application.company
    : null;
}
