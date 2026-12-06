import axios, { type AxiosInstance } from "axios";
import { env } from "@/lib/env";
import { ApiError, normalizeApiError } from "@/lib/api-error";

type UnauthorizedHandler = () => void;

const AUTH_EXCLUDED_PATHS = new Set(["/login", "/register", "/logout", "/me"]);

let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a single centralized handler invoked on mid-session 401 responses
 * (excluding /login, /register, /logout, and startup /me checks).
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

function extractNormalizedPath(requestUrl?: string): string {
  if (!requestUrl) return "";
  try {
    const parsed = requestUrl.startsWith("http")
      ? new URL(requestUrl)
      : new URL(requestUrl, "http://localhost");
    return parsed.pathname.replace(/\/+$/, "") || "/";
  } catch {
    return requestUrl.split("?")[0].replace(/\/+$/, "") || "/";
  }
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl || undefined,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const resolvedBaseUrl = (config.baseURL || env.apiBaseUrl || "").replace(/\/+$/, "");

  if (!resolvedBaseUrl) {
    return Promise.reject(
      new ApiError({
        message:
          "NEXT_PUBLIC_API_BASE_URL is not configured. Add NEXT_PUBLIC_API_BASE_URL=http://localhost:5000 to .env.local and restart the Next.js dev server.",
        status: 0,
        code: "API_BASE_URL_MISSING",
      }),
    );
  }

  config.baseURL = resolvedBaseUrl;

  if (config.data instanceof FormData && config.headers) {
    if (typeof config.headers.delete === "function") {
      config.headers.delete("Content-Type");
    } else {
      delete config.headers["Content-Type"];
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);

    if (normalized.status === 401 && unauthorizedHandler) {
      const requestUrl = axios.isAxiosError(error) ? error.config?.url : undefined;
      const path = extractNormalizedPath(requestUrl);

      if (!AUTH_EXCLUDED_PATHS.has(path)) {
        unauthorizedHandler();
      }
    }

    return Promise.reject(normalized);
  },
);
