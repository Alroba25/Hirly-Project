"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  companyProfileQueryKeys,
  fetchCompanyLogoBlob,
} from "@/features/company/services/company-profile.service";

/**
 * Fetches the authenticated company logo via TanStack Query + Axios (withCredentials: true,
 * responseType: "blob") so the logo is cached across navigations instead of re-fetching on
 * every mount, and revokes the Object URL cleanly on change or unmount.
 */
export function useCompanyLogoObjectUrl(cacheKey?: string | null): string | null {
  const logoQuery = useQuery({
    queryKey: [...companyProfileQueryKeys.all, "logo-blob", cacheKey ?? "none"],
    queryFn: fetchCompanyLogoBlob,
    enabled: Boolean(cacheKey),
    staleTime: Infinity,
    gcTime: 15 * 60 * 1000,
    retry: false,
  });

  const objectUrl = useMemo(() => {
    if (!cacheKey || !logoQuery.data) return null;
    return URL.createObjectURL(logoQuery.data);
  }, [cacheKey, logoQuery.data]);

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  return objectUrl;
}
