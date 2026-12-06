import { env } from "@/lib/env";
import { apiGet } from "@/services/api-helpers";
import type {
  PublicJob,
  PublicJobDetailData,
  PublicJobsListData,
  PublicJobsQueryParams,
} from "@/features/jobs/types/job.types";

export const publicJobsQueryKeys = {
  all: ["public-jobs"] as const,
  list: (params: PublicJobsQueryParams) => [...publicJobsQueryKeys.all, "list", params] as const,
  detail: (jobId: string) => [...publicJobsQueryKeys.all, "detail", jobId] as const,
};

function cleanQueryParams(params: PublicJobsQueryParams): Record<string, string | number> {
  const cleaned: Record<string, string | number> = {};

  if (params.search?.trim()) cleaned.search = params.search.trim();
  if (params.department?.trim()) cleaned.department = params.department.trim();
  if (params.employmentType) cleaned.employmentType = params.employmentType;
  if (params.workMode) cleaned.workMode = params.workMode;
  if (params.experienceRange) cleaned.experienceRange = params.experienceRange;
  if (params.city?.trim()) cleaned.city = params.city.trim();
  if (params.country?.trim()) cleaned.country = params.country.trim();
  if (params.sort) cleaned.sort = params.sort;
  if (params.page && params.page >= 1) cleaned.page = params.page;
  if (params.limit && params.limit >= 1) cleaned.limit = params.limit;

  return cleaned;
}

export async function fetchPublicJobs(
  params: PublicJobsQueryParams = {},
  signal?: AbortSignal,
): Promise<PublicJobsListData> {
  const response = await apiGet<PublicJobsListData>("/jobs", {
    params: cleanQueryParams(params),
    signal,
  });
  return response.data;
}

export async function fetchPublicJobById(jobId: string): Promise<PublicJob> {
  const response = await apiGet<PublicJobDetailData>(`/jobs/${jobId}`);
  return response.data.job;
}

export function getPublicCompanyLogoUrl(companyId: string, cacheKey?: string | null): string {
  const base = env.apiBaseUrl.replace(/\/+$/, "");
  const query = cacheKey ? `?v=${encodeURIComponent(cacheKey)}` : "";
  return `${base}/jobs/companies/${encodeURIComponent(companyId)}/logo${query}`;
}
