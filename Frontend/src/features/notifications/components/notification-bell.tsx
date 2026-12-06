"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bell, Check, CheckCheck, Loader2 } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useUnreadNotificationCount,
} from "@/features/notifications/hooks/use-notifications";
import {
  resolveNotificationHref,
  type AppNotification,
} from "@/features/notifications/types/notification.types";
import { formatRelativeTime } from "@/utils/format";
import { cn } from "@/utils/cn";

export interface NotificationBellProps {
  viewAllHref?: string;
}

export function NotificationBell({ viewAllHref }: NotificationBellProps) {
  const router = useRouter();
  const { role, isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadQuery = useUnreadNotificationCount({ enabled: isAuthenticated });
  const listQuery = useNotificationsList(
    { page: 1, limit: 6 },
    { enabled: isAuthenticated && open },
  );
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const unreadCount = unreadQuery.data ?? listQuery.data?.unreadCount ?? 0;

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleNotificationClick = async (notification: AppNotification) => {
    if (!notification.isRead) {
      try {
        await markReadMutation.mutateAsync(notification._id);
      } catch {
        // Keep navigation responsive even if marking read fails transiently.
      }
    }

    const href = resolveNotificationHref(notification, role);
    setOpen(false);
    if (href) {
      router.push(href);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary transition-all duration-150 hover:border-brand hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-brand px-1 font-mono text-[10px] font-bold text-white shadow-xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            role="dialog"
            aria-label="Recent notifications"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-50 mt-2 w-[340px] overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-elevated)] sm:w-[380px]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-semibold text-ink">Notifications</h2>
                {unreadCount > 0 ? (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-brand">
                    {unreadCount} unread
                  </span>
                ) : null}
              </div>

              {unreadCount > 0 ? (
                <button
                  type="button"
                  disabled={markAllMutation.isPending}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    markAllMutation.mutate();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-brand transition-all duration-150 hover:bg-brand hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:opacity-50 cursor-pointer"
                >
                  {markAllMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCheck className="h-3.5 w-3.5" />
                  )}
                  Mark all read
                </button>
              ) : null}
            </div>

            {markAllMutation.isError || markReadMutation.isError ? (
              <div
                role="alert"
                className="border-b border-red-200 bg-danger-soft px-4 py-2 text-xs font-medium text-red-700"
              >
                Unable to update notification status. Please try again.
              </div>
            ) : null}

            <div className="max-h-96 overflow-y-auto divide-y divide-line">
              {listQuery.isPending ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-ink-muted">
                  <Loader2 className="h-4 w-4 animate-spin text-brand" />
                  Loading notifications...
                </div>
              ) : listQuery.isError ? (
                <div className="px-4 py-8 text-center text-xs text-danger">
                  Could not load notifications.
                </div>
              ) : !listQuery.data || listQuery.data.notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-medium text-ink">All caught up</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    You have no notifications yet.
                  </p>
                </div>
              ) : (
                listQuery.data.notifications.map((item) => {
                  const targetHref = resolveNotificationHref(item, role);
                  return (
                    <div
                      key={item._id}
                      className={cn(
                        "flex items-start gap-3 px-4 py-3 transition-colors",
                        !item.isRead ? "bg-brand-soft/30" : "bg-surface",
                        targetHref && "hover:bg-surface-subtle",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          item.isRead ? "bg-line-strong" : "bg-brand",
                        )}
                      />

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => void handleNotificationClick(item)}
                          className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 rounded cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-ink">{item.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                            {item.message}
                          </p>
                          <p className="mt-1 text-[11px] text-ink-muted">
                            {formatRelativeTime(item.createdAt)}
                          </p>
                        </button>
                      </div>

                      {!item.isRead ? (
                        <button
                          type="button"
                          aria-label="Mark notification as read"
                          disabled={markReadMutation.isPending}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            markReadMutation.mutate(item._id);
                          }}
                          className="shrink-0 rounded-lg p-1.5 text-ink-muted transition-all duration-150 hover:bg-brand-soft hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            {viewAllHref ? (
              <div className="border-t border-line bg-surface-subtle/60 px-4 py-2.5">
                <Link
                  href={viewAllHref}
                  onClick={() => setOpen(false)}
                  className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-brand transition-colors hover:text-brand-hover"
                >
                  <span>View all notifications</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
