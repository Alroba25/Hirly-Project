import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { env } from "@/lib/env";
import { apiGet, apiPatch, apiPost } from "@/services/api-helpers";
import type { ApplicationStatus } from "@/features/applications/types/application.types";
import type {
  AiScreeningRecord,
  CompanyApplication,
  CompanyApplicationsListData,
  CompanyQuestionSet,
} from "@/features/company/types/company.types";
import type { MicroInterviewSession } from "@/features/interviews/types/interview.types";

export interface CompanyApplicationsQueryParams {
  jobId?: string;
  status?: ApplicationStatus | "";
  page?: number;
  limit?: number;
}

export const companyApplicationsQueryKeys = {
  all: ["company-applications"] as const,
  list: (params: CompanyApplicationsQueryParams) =>
    [...companyApplicationsQueryKeys.all, "list", params] as const,
  detail: (applicationId: string) =>
    [...companyApplicationsQueryKeys.all, "detail", applicationId] as const,
  questions: (applicationId: string) =>
    [...companyApplicationsQueryKeys.all, "questions", applicationId] as const,
  interview: (applicationId: string) =>
    [...companyApplicationsQueryKeys.all, "interview", applicationId] as const,
  screening: (applicationId: string) =>
    [...companyApplicationsQueryKeys.all, "screening", applicationId] as const,
};

export async function fetchCompanyApplications(
  params: CompanyApplicationsQueryParams = {},
): Promise<CompanyApplicationsListData> {
  const cleaned: Record<string, string | number> = {};
  if (params.jobId) cleaned.jobId = params.jobId;
  if (params.status) cleaned.status = params.status;
  if (params.page && params.page >= 1) cleaned.page = params.page;
  if (params.limit && params.limit >= 1) cleaned.limit = params.limit;

  const response = await apiGet<CompanyApplicationsListData>("/company/applications", {
    params: cleaned,
  });
  return response.data;
}

export async function fetchCompanyApplicationById(
  applicationId: string,
): Promise<CompanyApplication> {
  const response = await apiGet<{ application: CompanyApplication }>(
    `/company/applications/${applicationId}`,
  );
  return response.data.application;
}

export async function updateCompanyApplicationStatus(
  applicationId: string,
  payload: { status: ApplicationStatus; note?: string | null },
): Promise<CompanyApplication> {
  const response = await apiPatch<
    { application: CompanyApplication },
    { status: ApplicationStatus; note?: string | null }
  >(`/company/applications/${applicationId}/status`, {
    status: payload.status,
    note: payload.note?.trim() ? payload.note.trim() : null,
  });
  return response.data.application;
}

export async function downloadCompanyApplicationCv(
  applicationId: string,
  fallbackFilename = "candidate-cv.pdf",
): Promise<void> {
  const response = await apiClient.get<Blob>(`/company/applications/${applicationId}/cv`, {
    responseType: "blob",
  });

  const contentDisposition = response.headers["content-disposition"] as string | undefined;
  let filename = fallbackFilename;

  if (contentDisposition) {
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    const asciiMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
    if (utf8Match?.[1]) filename = decodeURIComponent(utf8Match[1]);
    else if (asciiMatch?.[1]) filename = asciiMatch[1];
  }

  const blobUrl = window.URL.createObjectURL(response.data);
  try {
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.URL.revokeObjectURL(blobUrl);
  }
}

export async function fetchCompanyApplicationQuestions(
  applicationId: string,
): Promise<CompanyQuestionSet | null> {
  try {
    const response = await apiGet<{ questionSet: CompanyQuestionSet }>(
      `/company/applications/${applicationId}/questions`,
    );
    return response.data.questionSet;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function generateCompanyApplicationQuestions(
  applicationId: string,
  questionCount = 5,
): Promise<{ questionSet: CompanyQuestionSet; alreadyGenerated: boolean }> {
  const response = await apiPost<
    { questionSet: CompanyQuestionSet; alreadyGenerated: boolean },
    { questionCount: number }
  >(
    `/company/applications/${applicationId}/questions/generate`,
    { questionCount },
    { timeout: 60_000 },
  );
  return response.data;
}

export async function fetchCompanyApplicationInterview(
  applicationId: string,
): Promise<MicroInterviewSession | null> {
  try {
    const response = await apiGet<{ session: MicroInterviewSession }>(
      `/company/applications/${applicationId}/interview`,
    );
    return response.data.session;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function getCompanyInterviewVideoStreamUrl(applicationId: string): string {
  const base = env.apiBaseUrl.replace(/\/+$/, "");
  return `${base}/company/applications/${applicationId}/interview/video`;
}

export async function fetchCompanyApplicationScreening(
  applicationId: string,
): Promise<AiScreeningRecord | null> {
  try {
    const response = await apiGet<{ screening: AiScreeningRecord }>(
      `/company/applications/${applicationId}/screening`,
    );
    return response.data.screening;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function startCompanyApplicationScreening(
  applicationId: string,
): Promise<{ screening: AiScreeningRecord; message?: string }> {
  const response = await apiPost<{ screening: AiScreeningRecord }>(
    `/company/applications/${applicationId}/screening/start`,
    undefined,
    { timeout: 60_000 },
  );
  return {
    screening: response.data.screening,
    message: response.message,
  };
}
