import { Badge, type BadgeVariant } from "@/components/ui";
import { JOB_STATUS_LABELS, type JobStatus } from "@/features/company/types/company.types";

const JOB_STATUS_VARIANTS: Record<JobStatus, BadgeVariant> = {
  draft: "warning",
  published: "accent",
  closed: "neutral",
};

export function JobStatusBadge({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  return (
    <Badge variant={JOB_STATUS_VARIANTS[status]} dot className={className}>
      {JOB_STATUS_LABELS[status]}
    </Badge>
  );
}
