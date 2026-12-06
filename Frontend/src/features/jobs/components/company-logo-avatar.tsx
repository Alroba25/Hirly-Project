"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";
import { getPublicCompanyLogoUrl } from "@/features/jobs/services/public-jobs.service";
import type { PublicJobCompany } from "@/features/jobs/types/job.types";
import { cn } from "@/utils/cn";

export interface CompanyLogoAvatarProps {
  company: PublicJobCompany | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CompanyLogoAvatarProps["size"]>, string> = {
  sm: "h-10 w-10 rounded-xl text-xs",
  md: "h-12 w-12 rounded-xl text-sm",
  lg: "h-14 w-14 rounded-2xl text-base",
};

const ICON_CLASSES: Record<NonNullable<CompanyLogoAvatarProps["size"]>, string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

function getCompanyInitials(companyName?: string): string {
  if (!companyName?.trim()) return "";
  const words = companyName.trim().split(/\s+/);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

export function CompanyLogoAvatar({
  company,
  size = "md",
  className,
}: CompanyLogoAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const logoSrc =
    company?._id && company.hasLogo
      ? getPublicCompanyLogoUrl(company._id, company.logoUpdatedAt)
      : null;

  const showImage = Boolean(logoSrc && failedSrc !== logoSrc);
  const initials = getCompanyInitials(company?.companyName);

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border border-line bg-surface-subtle shadow-xs",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {showImage && logoSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoSrc}
          alt={`${company?.companyName ?? "Company"} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(logoSrc)}
          className="h-full w-full object-cover"
        />
      ) : initials ? (
        <span className="font-display font-bold tracking-tight text-brand">
          {initials}
        </span>
      ) : (
        <Building2 className={cn("text-ink-muted", ICON_CLASSES[size])} />
      )}
    </div>
  );
}
