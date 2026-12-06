import type { PaginationInfo } from "@/features/jobs/types/job.types";
import type { UserRole } from "@/types/auth";

export const NOTIFICATION_TYPES = [
  "application_submitted",
  "application_status_changed",
  "interview_questions_ready",
  "micro_interview_submitted",
  "ai_screening_completed",
  "ai_screening_failed",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface NotificationMetadata {
  applicationId?: string | null;
  jobId?: string | null;
  interviewId?: string | null;
  screeningId?: string | null;
  status?: string | null;
}

export interface AppNotification {
  _id: string;
  recipient: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata: NotificationMetadata;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationsQueryParams {
  isRead?: boolean;
  page?: number;
  limit?: number;
}

export interface NotificationsListData {
  notifications: AppNotification[];
  unreadCount: number;
  pagination: PaginationInfo;
}

export interface UnreadCountData {
  unreadCount: number;
}

export interface MarkNotificationReadData {
  notification: AppNotification;
}

export interface MarkAllReadData {
  markedCount: number;
}

/**
 * Resolves a safe navigation target from notification metadata based on the active user's role.
 */
export function resolveNotificationHref(
  notification: AppNotification,
  role: UserRole | null,
): string | null {
  const { applicationId, jobId } = notification.metadata ?? {};

  if (role === "candidate") {
    if (applicationId) return `/candidate/applications/${applicationId}`;
    if (jobId) return `/candidate/jobs/${jobId}`;
    return null;
  }

  if (role === "company") {
    if (applicationId) return `/company/applications/${applicationId}`;
    if (jobId) return `/company/jobs/${jobId}`;
    return null;
  }

  return null;
}
