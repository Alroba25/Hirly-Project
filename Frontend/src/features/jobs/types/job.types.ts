import type { ExperienceRange } from "@/features/candidate/types/candidate-profile.types";

export const EMPLOYMENT_TYPES = [
  "full-time",
  "part-time",
  "contract",
  "internship",
  "freelance",
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  internship: "Internship",
  freelance: "Freelance",
};

export const WORK_MODES = ["on-site", "remote", "hybrid"] as const;

export type WorkMode = (typeof WORK_MODES)[number];

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  "on-site": "On-site",
  remote: "Remote",
  hybrid: "Hybrid",
};

export const PUBLIC_JOB_SORTS = ["newest", "oldest", "deadline"] as const;

export type PublicJobSort = (typeof PUBLIC_JOB_SORTS)[number];

export const PUBLIC_JOB_SORT_LABELS: Record<PublicJobSort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  deadline: "Closing soonest",
};

export interface JobLocation {
  city: string;
  country: string;
}

export interface PublicJobSalary {
  min: number;
  max: number;
  currency: string;
}

export interface PublicJobCompany {
  _id: string;
  companyName: string;
  industry?: string | null;
  companySize?: string | null;
  location?: JobLocation | null;
  description?: string | null;
  websiteUrl?: string | null;
  linkedinUrl?: string | null;
  hasLogo?: boolean;
  logoUpdatedAt?: string | null;
}

export interface PublicJob {
  _id: string;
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
  salary: PublicJobSalary | null;
  status: "published" | "draft" | "closed";
  publishedAt: string | null;
  applicationDeadline: string | null;
  company: PublicJobCompany | string;
}

export interface PublicJobsQueryParams {
  search?: string;
  department?: string;
  employmentType?: EmploymentType | "";
  workMode?: WorkMode | "";
  experienceRange?: ExperienceRange | "";
  city?: string;
  country?: string;
  sort?: PublicJobSort;
  page?: number;
  limit?: number;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PublicJobsListData {
  jobs: PublicJob[];
  pagination: PaginationInfo;
}

export interface PublicJobDetailData {
  job: PublicJob;
}

export function getPublicJobCompany(job: PublicJob): PublicJobCompany | null {
  return typeof job.company === "object" && job.company !== null ? job.company : null;
}
