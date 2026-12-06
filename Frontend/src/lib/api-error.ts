import axios, { AxiosError } from "axios";
import type { ApiErrorPayload } from "@/types/api";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fieldErrors?: Record<string, string[]>;
  public readonly isNetworkError: boolean;

  constructor(options: {
    message: string;
    status: number;
    code?: string;
    fieldErrors?: Record<string, string[]>;
    isNetworkError?: boolean;
  }) {
    super(options.message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code ?? "API_ERROR";
    this.fieldErrors = options.fieldErrors;
    this.isNetworkError = options.isNetworkError ?? false;
  }
}

function normalizeFieldErrors(
  errors: ApiErrorPayload["errors"],
): Record<string, string[]> | undefined {
  if (!errors) return undefined;

  if (Array.isArray(errors)) {
    const grouped: Record<string, string[]> = {};
    for (const item of errors) {
      const key = item.field ?? "general";
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(item.message);
    }
    return grouped;
  }

  const normalized: Record<string, string[]> = {};
  for (const [field, value] of Object.entries(errors)) {
    normalized[field] = Array.isArray(value) ? value : [value];
  }
  return normalized;
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiErrorPayload>;

    if (!axiosError.response) {
      return new ApiError({
        message: "Unable to reach the Hirely server. Check your network connection and try again.",
        status: 0,
        code: "NETWORK_ERROR",
        isNetworkError: true,
      });
    }

    const { status, data } = axiosError.response;
    const defaultMessage =
      status === 401
        ? "Your session has expired or you are not signed in."
        : status === 403
          ? "You do not have permission to perform this action."
          : status === 404
            ? "The requested resource could not be found."
            : status === 429
              ? "Too many attempts. Please wait a few minutes and try again."
              : status >= 500
                ? "An unexpected server error occurred. Please try again shortly."
                : "Request could not be completed.";

    return new ApiError({
      message: data?.message || defaultMessage,
      status,
      code: data?.code ?? `HTTP_${status}`,
      fieldErrors: normalizeFieldErrors(data?.errors),
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      message: error.message,
      status: 0,
      code: "CLIENT_ERROR",
    });
  }

  return new ApiError({
    message: "An unexpected error occurred.",
    status: 0,
    code: "UNKNOWN_ERROR",
  });
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
