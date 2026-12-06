import { apiGet, apiPatch, apiPost } from "@/services/api-helpers";
import type {
  CompanyJob,
  CompanyJobsListData,
  CompanyJobsQueryParams,
  CreateCompanyJobPayload,
  UpdateCompanyJobPayload,
} from "@/features/company/types/company.types";

export const companyJobsQueryKeys = {
  all: ["company-jobs"] as const,
  list: (params: CompanyJobsQueryParams) =>
    [...companyJobsQueryKeys.all, "list", params] as const,
  detail: (jobId: string) => [...companyJobsQueryKeys.all, "detail", jobId] as const,
};

export async function fetchCompanyJobs(
  params: CompanyJobsQueryParams = {},
): Promise<CompanyJobsListData> {
  const cleaned: Record<string, string | number> = {};
  if (params.status) cleaned.status = params.status;
  if (params.department?.trim()) cleaned.department = params.department.trim();
  if (params.search?.trim()) cleaned.search = params.search.trim();
  if (params.page && params.page >= 1) cleaned.page = params.page;
  if (params.limit && params.limit >= 1) cleaned.limit = params.limit;

  const response = await apiGet<CompanyJobsListData>("/company/jobs", { params: cleaned });
  return response.data;
}

export async function fetchCompanyJobById(jobId: string): Promise<CompanyJob> {
  const response = await apiGet<{ job: CompanyJob }>(`/company/jobs/${jobId}`);
  return response.data.job;
}

export async function createCompanyJob(
  payload: CreateCompanyJobPayload,
): Promise<CompanyJob> {
  const response = await apiPost<{ job: CompanyJob }, CreateCompanyJobPayload>(
    "/company/jobs",
    payload,
  );
  return response.data.job;
}

export async function updateCompanyJob(
  jobId: string,
  payload: UpdateCompanyJobPayload,
): Promise<CompanyJob> {
  const response = await apiPatch<{ job: CompanyJob }, UpdateCompanyJobPayload>(
    `/company/jobs/${jobId}`,
    payload,
  );
  return response.data.job;
}

export async function publishCompanyJob(jobId: string): Promise<CompanyJob> {
  const response = await apiPost<{ job: CompanyJob }>(`/company/jobs/${jobId}/publish`);
  return response.data.job;
}

export async function closeCompanyJob(jobId: string): Promise<CompanyJob> {
  const response = await apiPost<{ job: CompanyJob }>(`/company/jobs/${jobId}/close`);
  return response.data.job;
}

export async function reopenCompanyJob(jobId: string): Promise<CompanyJob> {
  const response = await apiPost<{ job: CompanyJob }>(`/company/jobs/${jobId}/reopen`);
  return response.data.job;
}
