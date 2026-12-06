import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { env } from "@/lib/env";
import { apiGet, apiPost } from "@/services/api-helpers";
import type {
  CandidateQuestionSet,
  CandidateQuestionSetResponseData,
  InterviewSessionResponseData,
  MicroInterviewSession,
  StartInterviewResponseData,
} from "@/features/interviews/types/interview.types";
import type { ApiResponse } from "@/types/api";

export const candidateInterviewQueryKeys = {
  all: ["candidate-interviews"] as const,
  questions: (applicationId: string) =>
    [...candidateInterviewQueryKeys.all, "questions", applicationId] as const,
  session: (applicationId: string) =>
    [...candidateInterviewQueryKeys.all, "session", applicationId] as const,
};

/**
 * Fetches interview questions for the candidate's application.
 * Returns null when the Backend responds with 404 (not generated yet).
 */
export async function fetchCandidateInterviewQuestions(
  applicationId: string,
): Promise<CandidateQuestionSet | null> {
  try {
    const response = await apiGet<CandidateQuestionSetResponseData>(
      `/candidate/applications/${applicationId}/questions`,
    );
    return response.data.questionSet;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Fetches the candidate's micro-interview session.
 * Returns null when the Backend responds with 404 (session not started yet).
 */
export async function fetchCandidateInterviewSession(
  applicationId: string,
): Promise<MicroInterviewSession | null> {
  try {
    const response = await apiGet<InterviewSessionResponseData>(
      `/candidate/applications/${applicationId}/interview`,
    );
    return response.data.session;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function startCandidateInterviewSession(
  applicationId: string,
): Promise<StartInterviewResponseData> {
  const response = await apiPost<StartInterviewResponseData>(
    `/candidate/applications/${applicationId}/interview/start`,
  );
  return response.data;
}

/**
 * Normalizes a recorded MediaRecorder Blob into a File whose MIME type and extension
 * match the Backend Multer whitelist (video/webm -> .webm, video/mp4 -> .mp4).
 */
export function buildUploadableVideoFile(blob: Blob): File {
  const rawType = (blob.type || "").toLowerCase();
  const isMp4 = rawType.includes("mp4");
  const baseMime = isMp4 ? "video/mp4" : "video/webm";
  const extension = isMp4 ? "mp4" : "webm";

  return new File([blob], `micro-interview.${extension}`, {
    type: baseMime,
  });
}

export async function uploadCandidateInterviewVideo(
  applicationId: string,
  videoFile: File,
  onProgress?: (percent: number) => void,
): Promise<MicroInterviewSession> {
  const formData = new FormData();
  formData.append("video", videoFile);

  const { data } = await apiClient.post<ApiResponse<InterviewSessionResponseData>>(
    `/candidate/applications/${applicationId}/interview/video`,
    formData,
    {
      timeout: 180_000,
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

  return data.data.session;
}

export function getCandidateInterviewVideoStreamUrl(applicationId: string): string {
  const base = env.apiBaseUrl.replace(/\/+$/, "");
  return `${base}/candidate/applications/${applicationId}/interview/video`;
}
