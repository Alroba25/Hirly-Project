import { Badge, type BadgeVariant } from "@/components/ui";
import type {
  AiScreeningStatus,
  InterviewStatus,
} from "@/features/interviews/types/interview.types";

const INTERVIEW_STATUS_CONFIG: Record<
  InterviewStatus,
  { label: string; variant: BadgeVariant }
> = {
  in_progress: { label: "In Progress", variant: "brand" },
  submitted: { label: "Video Submitted", variant: "accent" },
};

const AI_SCREENING_STATUS_CONFIG: Record<
  AiScreeningStatus,
  { label: string; variant: BadgeVariant }
> = {
  not_started: { label: "Not Started", variant: "neutral" },
  pending: { label: "Queued for Screening", variant: "brand" },
  processing: { label: "Processing Screening", variant: "brand" },
  completed: { label: "Screening Completed", variant: "accent" },
  failed: { label: "Screening Failed", variant: "danger" },
};

export function InterviewStatusBadge({
  status,
  className,
}: {
  status: InterviewStatus;
  className?: string;
}) {
  const config = INTERVIEW_STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} dot className={className}>
      {config.label}
    </Badge>
  );
}

export function AiScreeningStatusBadge({
  status,
  className,
}: {
  status: AiScreeningStatus;
  className?: string;
}) {
  const config = AI_SCREENING_STATUS_CONFIG[status];
  return (
    <Badge variant={config.variant} dot className={className}>
      {config.label}
    </Badge>
  );
}
