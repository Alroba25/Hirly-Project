import { Badge, type BadgeVariant } from "@/components/ui";
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from "@/features/applications/types/application.types";

const STATUS_BADGE_VARIANTS: Record<ApplicationStatus, BadgeVariant> = {
  applied: "neutral",
  under_review: "brand",
  video_screening: "brand",
  shortlisted: "accent",
  interview_scheduled: "accent",
  offered: "accent",
  hired: "accent",
  rejected: "danger",
  withdrawn: "warning",
};

export function ApplicationStatusBadge({
  status,
  className,
}: {
  status: ApplicationStatus;
  className?: string;
}) {
  return (
    <Badge variant={STATUS_BADGE_VARIANTS[status]} dot className={className}>
      {APPLICATION_STATUS_LABELS[status]}
    </Badge>
  );
}
