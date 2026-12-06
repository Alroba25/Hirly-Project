"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  notificationsQueryKeys,
} from "@/features/notifications/services/notifications.service";
import type {
  NotificationsListData,
  NotificationsQueryParams,
} from "@/features/notifications/types/notification.types";

export function useNotificationsList(
  params: NotificationsQueryParams = {},
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: notificationsQueryKeys.list(params),
    queryFn: () => fetchNotifications(params),
    enabled: options?.enabled ?? true,
    staleTime: 2 * 60 * 1000,
  });
}

export function useUnreadNotificationCount(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: notificationsQueryKeys.unreadCount(),
    queryFn: fetchUnreadNotificationCount,
    enabled: options?.enabled ?? true,
    staleTime: 2 * 60 * 1000,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) => markNotificationAsRead(notificationId),
    onSuccess: (updatedNotification) => {
      queryClient.setQueryData<number>(notificationsQueryKeys.unreadCount(), (prev) =>
        typeof prev === "number" ? Math.max(0, prev - 1) : 0,
      );

      queryClient.setQueriesData<NotificationsListData>(
        { queryKey: [...notificationsQueryKeys.all, "list"] },
        (old) => {
          if (!old) return old;
          const wasUnread = old.notifications.some(
            (n) => n._id === updatedNotification._id && !n.isRead,
          );
          return {
            ...old,
            unreadCount: wasUnread ? Math.max(0, old.unreadCount - 1) : old.unreadCount,
            notifications: old.notifications.map((n) =>
              n._id === updatedNotification._id ? { ...n, ...updatedNotification, isRead: true } : n,
            ),
          };
        },
      );

      void queryClient.invalidateQueries({ queryKey: notificationsQueryKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: () => {
      const nowIso = new Date().toISOString();

      queryClient.setQueryData<number>(notificationsQueryKeys.unreadCount(), 0);

      queryClient.setQueriesData<NotificationsListData>(
        { queryKey: [...notificationsQueryKeys.all, "list"] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            unreadCount: 0,
            notifications: old.notifications.map((n) =>
              n.isRead ? n : { ...n, isRead: true, readAt: nowIso },
            ),
          };
        },
      );

      void queryClient.invalidateQueries({ queryKey: notificationsQueryKeys.all });
    },
  });
}
