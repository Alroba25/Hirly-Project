import { apiGet, apiPost } from "@/services/api-helpers";
import type {
  CandidateApplication,
  CandidateApplicationDetailData,
  CandidateApplicationsListData,
  CandidateApplicationsQueryParams,
} from "@/features/applications/types/application.types";

export const candidateApplicationsQueryKeys = {
  all: ["candidate-applications"] as const,
  list: (params: CandidateApplicationsQueryParams) =>
    [...candidateApplicationsQueryKeys.all, "list", params] as const,
  detail: (applicationId: string) =>
    [...candidateApplicationsQueryKeys.all, "detail", applicationId] as const,
};

export async function fetchCandidateApplications(
  params: CandidateApplicationsQueryParams = {},
): Promise<CandidateApplicationsListData> {
  const cleaned: Record<string, string | number> = {};
  if (params.status) cleaned.status = params.status;
  if (params.page && params.page >= 1) cleaned.page = params.page;
  if (params.limit && params.limit >= 1) cleaned.limit = params.limit;

  const response = await apiGet<CandidateApplicationsListData>("/candidate/applications", {
    params: cleaned,
  });
  return response.data;
}

export async function fetchCandidateApplicationById(
  applicationId: string,
): Promise<CandidateApplication> {
  const response = await apiGet<CandidateApplicationDetailData>(
    `/candidate/applications/${applicationId}`,
  );
  return response.data.application;
}

export interface ApplyToJobPayload {
  coverNote?: string | null;
}

export async function applyToJob(
  jobId: string,
  payload: ApplyToJobPayload = {},
): Promise<CandidateApplication> {
  const response = await apiPost<CandidateApplicationDetailData, ApplyToJobPayload>(
    `/jobs/${jobId}/apply`,
    {
      coverNote: payload.coverNote?.trim() ? payload.coverNote.trim() : null,
    },
  );
  return response.data.application;
}
