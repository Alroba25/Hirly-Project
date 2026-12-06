"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Bell, Check, CheckCheck } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from "@/features/notifications/hooks/use-notifications";
import {
  resolveNotificationHref,
  type AppNotification,
} from "@/features/notifications/types/notification.types";
import { formatDateTime, formatRelativeTime } from "@/utils/format";
import { cn } from "@/utils/cn";

type NotificationFilter = "all" | "unread";

export function NotificationsPanel() {
  const router = useRouter();
  const { role } = useAuth();
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [page, setPage] = useState(1);
  const limit = 10;

  const query = useNotificationsList({
    isRead: filter === "unread" ? false : undefined,
    page,
    limit,
  });

  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const unreadCount = query.data?.unreadCount ?? 0;

  const handleOpenResource = async (notification: AppNotification) => {
    if (!notification.isRead) {
      try {
        await markReadMutation.mutateAsync(notification._id);
      } catch {
        // Proceed to target route even if marking read fails transiently.
      }
    }
    const href = resolveNotificationHref(notification, role);
    if (href) {
      router.push(href);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              Notifications
            </h1>
            <Badge variant={unreadCount > 0 ? "brand" : "neutral"} dot>
              {unreadCount} unread
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Updates on your applications, interview readiness, and status changes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-line bg-canvas p-1">
            {(["all", "unread"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setFilter(tab);
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer",
                  filter === tab
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink-secondary",
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            disabled={unreadCount === 0 || markAllMutation.isPending}
            isLoading={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
          >
            Mark all read
          </Button>
        </div>
      </div>

      {/* Content */}
      {query.isPending ? (
        <LoadingState
          title="Loading notifications..."
          description="Fetching your latest Hirely updates."
        />
      ) : query.isError ? (
        <ErrorState
          title="Unable to load notifications"
          description={
            query.error instanceof ApiError
              ? query.error.message
              : "Please try again in a moment."
          }
          onRetry={() => void query.refetch()}
        />
      ) : query.data.notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5 text-brand" />}
          title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
          description={
            filter === "unread"
              ? "You're completely caught up on all unread updates."
              : "When companies review your applications or update statuses, notifications will appear here."
          }
        />
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul className="divide-y divide-line">
            {query.data.notifications.map((item) => {
              const targetHref = resolveNotificationHref(item, role);

              return (
                <li
                  key={item._id}
                  className={cn(
                    "flex flex-col gap-3 p-5 transition-colors sm:flex-row sm:items-start sm:justify-between",
                    !item.isRead ? "bg-brand-soft/25" : "bg-surface",
                  )}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full",
                        item.isRead ? "bg-line-strong" : "bg-brand",
                      )}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-ink">{item.title}</h2>
                        {!item.isRead ? <Badge variant="brand">Unread</Badge> : null}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                        {item.message}
                      </p>
                      <p
                        className="mt-1.5 text-xs text-ink-muted"
                        title={formatDateTime(item.createdAt)}
                      >
                        {formatRelativeTime(item.createdAt)} · {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-6 sm:pl-0">
                    {targetHref ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleOpenResource(item)}
                        rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                      >
                        View
                      </Button>
                    ) : null}

                    {!item.isRead ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={markReadMutation.isPending}
                        onClick={() => markReadMutation.mutate(item._id)}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        Mark read
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {query.data ? (
        <Pagination
          page={query.data.pagination.page}
          totalPages={query.data.pagination.totalPages}
          totalItems={query.data.pagination.total}
          pageSize={query.data.pagination.limit}
          onPageChange={setPage}
          disabled={query.isFetching}
        />
      ) : null}
    </div>
  );
}
