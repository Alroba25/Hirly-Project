/**
 * Public frontend environment configuration.
 * Only NEXT_PUBLIC_* variables are read here; never place secrets in public env vars.
 */

const rawApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

export const env = {
  apiBaseUrl: rawApiBaseUrl ? stripTrailingSlash(rawApiBaseUrl) : "",
  appUrl: rawAppUrl ? stripTrailingSlash(rawAppUrl) : "",
} as const;

export function getRequiredApiBaseUrl(): string {
  if (!env.apiBaseUrl) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is not configured. Copy .env.example to .env.local and set your Hirely Backend API URL.",
    );
  }
  return env.apiBaseUrl;
}
