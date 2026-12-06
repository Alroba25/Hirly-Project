import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { env } from "@/lib/env";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/services/api-helpers";
import type {
  CompanyProfile,
  CreateCompanyProfilePayload,
  UpdateCompanyProfilePayload,
} from "@/features/company/types/company.types";
import type { ApiResponse } from "@/types/api";

export const companyProfileQueryKeys = {
  all: ["company-profile"] as const,
  detail: () => [...companyProfileQueryKeys.all, "detail"] as const,
};

export async function fetchCompanyProfile(): Promise<CompanyProfile | null> {
  try {
    const response = await apiGet<{ profile: CompanyProfile }>("/company/profile");
    return response.data.profile;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function createCompanyProfile(
  payload: CreateCompanyProfilePayload,
): Promise<CompanyProfile> {
  const response = await apiPost<{ profile: CompanyProfile }, CreateCompanyProfilePayload>(
    "/company/profile",
    payload,
  );
  return response.data.profile;
}

export async function updateCompanyProfile(
  payload: UpdateCompanyProfilePayload,
): Promise<CompanyProfile> {
  const response = await apiPatch<{ profile: CompanyProfile }, UpdateCompanyProfilePayload>(
    "/company/profile",
    payload,
  );
  return response.data.profile;
}

export async function uploadCompanyLogo(file: File): Promise<CompanyProfile> {
  const formData = new FormData();
  formData.append("logo", file);

  const { data } = await apiClient.put<ApiResponse<{ profile: CompanyProfile }>>(
    "/company/profile/logo",
    formData,
    { timeout: 30_000 },
  );

  return data.data.profile;
}

export async function deleteCompanyLogo(): Promise<CompanyProfile> {
  const response = await apiDelete<{ profile: CompanyProfile }>("/company/profile/logo");
  return response.data.profile;
}

export async function fetchCompanyLogoBlob(): Promise<Blob> {
  const response = await apiClient.get<Blob>("/company/profile/logo", {
    responseType: "blob",
  });
  return response.data;
}

export function getCompanyLogoUrl(cacheKey?: string): string {
  const base = env.apiBaseUrl.replace(/\/+$/, "");
  const query = cacheKey ? `?v=${encodeURIComponent(cacheKey)}` : "";
  return `${base}/company/profile/logo${query}`;
}
