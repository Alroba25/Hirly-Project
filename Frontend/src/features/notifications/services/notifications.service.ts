import { apiGet, apiPatch } from "@/services/api-helpers";
import type {
  AppNotification,
  MarkAllReadData,
  MarkNotificationReadData,
  NotificationsListData,
  NotificationsQueryParams,
  UnreadCountData,
} from "@/features/notifications/types/notification.types";

export const notificationsQueryKeys = {
  all: ["notifications"] as const,
  list: (params: NotificationsQueryParams) =>
    [...notificationsQueryKeys.all, "list", params] as const,
  unreadCount: () => [...notificationsQueryKeys.all, "unread-count"] as const,
};

export async function fetchNotifications(
  params: NotificationsQueryParams = {},
): Promise<NotificationsListData> {
  const cleaned: Record<string, string | number | boolean> = {};
  if (typeof params.isRead === "boolean") cleaned.isRead = params.isRead;
  if (params.page && params.page >= 1) cleaned.page = params.page;
  if (params.limit && params.limit >= 1) cleaned.limit = params.limit;

  const response = await apiGet<NotificationsListData>("/notifications", {
    params: cleaned,
  });
  return response.data;
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const response = await apiGet<UnreadCountData>("/notifications/unread-count");
  return response.data.unreadCount;
}

export async function markNotificationAsRead(notificationId: string): Promise<AppNotification> {
  const response = await apiPatch<MarkNotificationReadData>(
    `/notifications/${notificationId}/read`,
  );
  return response.data.notification;
}

export async function markAllNotificationsAsRead(): Promise<MarkAllReadData> {
  const response = await apiPatch<MarkAllReadData>("/notifications/read-all");
  return response.data;
}
