import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { apiGet, apiPatch, apiPost } from "@/services/api-helpers";
import type {
  CandidateProfile,
  CandidateProfileResponseData,
  CreateCandidateProfilePayload,
  UpdateCandidateProfilePayload,
} from "@/features/candidate/types/candidate-profile.types";
import type { ApiResponse } from "@/types/api";

export const candidateProfileQueryKeys = {
  all: ["candidate-profile"] as const,
  detail: () => [...candidateProfileQueryKeys.all, "detail"] as const,
};

/**
 * Fetches the authenticated candidate's profile.
 * Returns null when the Backend responds with 404 (no profile created yet).
 */
export async function fetchCandidateProfile(): Promise<CandidateProfile | null> {
  try {
    const response = await apiGet<CandidateProfileResponseData>("/candidate/profile");
    return response.data.profile;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function createCandidateProfile(
  payload: CreateCandidateProfilePayload,
): Promise<CandidateProfile> {
  const response = await apiPost<CandidateProfileResponseData, CreateCandidateProfilePayload>(
    "/candidate/profile",
    payload,
  );
  return response.data.profile;
}

export async function updateCandidateProfile(
  payload: UpdateCandidateProfilePayload,
): Promise<CandidateProfile> {
  const response = await apiPatch<CandidateProfileResponseData, UpdateCandidateProfilePayload>(
    "/candidate/profile",
    payload,
  );
  return response.data.profile;
}

export async function uploadCandidateCv(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<CandidateProfile> {
  const formData = new FormData();
  formData.append("cv", file);

  const { data } = await apiClient.put<ApiResponse<CandidateProfileResponseData>>(
    "/candidate/profile/cv",
    formData,
    {
      timeout: 60_000,
      onUploadProgress: (progressEvent) => {
        if (!onProgress || !progressEvent.total) return;
        const percent = Math.min(
          100,
          Math.round((progressEvent.loaded * 100) / progressEvent.total),
        );
        onProgress(percent);
      },
    },
  );

  return data.data.profile;
}

export async function downloadCandidateCv(fallbackFilename = "cv.pdf"): Promise<void> {
  const response = await apiClient.get<Blob>("/candidate/profile/cv", {
    responseType: "blob",
  });

  const contentDisposition = response.headers["content-disposition"] as string | undefined;
  let filename = fallbackFilename;

  if (contentDisposition) {
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    const asciiMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
    if (utf8Match?.[1]) {
      filename = decodeURIComponent(utf8Match[1]);
    } else if (asciiMatch?.[1]) {
      filename = asciiMatch[1];
    }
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
