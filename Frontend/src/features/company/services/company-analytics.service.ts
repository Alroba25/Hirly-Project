import { ApiError } from "@/lib/api-error";
import { apiGet } from "@/services/api-helpers";
import type { CompanyDashboardAnalytics } from "@/features/company/types/company.types";

export const companyAnalyticsQueryKeys = {
  all: ["company-analytics"] as const,
  dashboard: () => [...companyAnalyticsQueryKeys.all, "dashboard"] as const,
};

/**
 * Fetches GET /company/analytics/dashboard.
 * Returns null when the Backend responds with 400 (company profile not created yet).
 */
export async function fetchCompanyDashboardAnalytics(): Promise<CompanyDashboardAnalytics | null> {
  try {
    const response = await apiGet<CompanyDashboardAnalytics>("/company/analytics/dashboard");
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      return null;
    }
    throw error;
  }
}
