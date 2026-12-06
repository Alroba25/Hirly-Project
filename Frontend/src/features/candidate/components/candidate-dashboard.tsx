"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  FileText,
  MapPin,
  UserCheck,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import {
  candidateProfileQueryKeys,
  fetchCandidateProfile,
} from "@/features/candidate/services/candidate-profile.service";
import {
  candidateApplicationsQueryKeys,
  fetchCandidateApplications,
} from "@/features/applications/services/candidate-applications.service";
import {
  getApplicationCompany,
  getApplicationJob,
} from "@/features/applications/types/application.types";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
} from "@/features/notifications/hooks/use-notifications";
import {
  resolveNotificationHref,
  type AppNotification,
} from "@/features/notifications/types/notification.types";
import { formatDate, formatLocation, formatRelativeTime } from "@/utils/format";
import { cn } from "@/utils/cn";

export function CandidateDashboard() {
  const router = useRouter();
  const { user, role, profileCompleted } = useAuth();

  const profileQuery = useQuery({
    queryKey: candidateProfileQueryKeys.detail(),
    queryFn: fetchCandidateProfile,
    staleTime: 60 * 1000,
  });

  const recentAppsQuery = useQuery({
    queryKey: candidateApplicationsQueryKeys.list({ page: 1, limit: 5 }),
    queryFn: () => fetchCandidateApplications({ page: 1, limit: 5 }),
    staleTime: 30 * 1000,
  });

  const notificationsQuery = useNotificationsList({ page: 1, limit: 5 });
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();

  const profile = profileQuery.data ?? null;
  const isProfileComplete = Boolean(profileCompleted ?? profile?.isProfileComplete);
  const totalApplications = recentAppsQuery.data?.pagination.total ?? 0;
  const recentApplications = recentAppsQuery.data?.applications ?? [];
  const unreadCount = notificationsQuery.data?.unreadCount ?? 0;
  const recentNotifications = notificationsQuery.data?.notifications ?? [];

  const firstName = user?.fullName?.split(" ")[0] ?? "there";

  const handleOpenNotification = async (item: AppNotification) => {
    if (!item.isRead) {
      try {
        await markReadMutation.mutateAsync(item._id);
      } catch {
        // Navigate even if mark-read fails transiently.
      }
    }
    const href = resolveNotificationHref(item, role);
    if (href) {
      router.push(href);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand/[0.06] blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isProfileComplete ? "accent" : "warning"} dot>
                {isProfileComplete ? "Profile Complete" : "Profile Incomplete"}
              </Badge>
              {profile?.primaryJobTitle ? (
                <span className="text-xs font-medium text-ink-muted">
                  {profile.primaryJobTitle}
                </span>
              ) : null}
              {profile?.location ? (
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <MapPin className="h-3 w-3" />
                  {formatLocation(profile.location)}
                </span>
              ) : null}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
              Discover open roles, track your submitted applications, and stay updated on every
              stage of your hiring journey.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/candidate/jobs"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Briefcase className="h-4 w-4" />
              <span>Browse Jobs</span>
            </Link>
            <Link
              href="/candidate/applications"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <span>View Applications</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Real-Data Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Profile Completion Card */}
        <Card variant="default" padding="md" className="flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Profile &amp; CV
              </p>
              <p className="mt-2 font-display text-xl font-bold text-ink">
                {profileQuery.isPending
                  ? "Checking..."
                  : isProfileComplete
                    ? "Ready to Apply"
                    : "Setup Needed"}
              </p>
            </div>
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl",
                isProfileComplete
                  ? "bg-accent-soft text-accent-hover"
                  : "bg-warning-soft text-amber-700",
              )}
            >
              {isProfileComplete ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <UserCheck className="h-5 w-5" />
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
            <span className="truncate text-ink-secondary">
              {profile?.cv?.originalName
                ? `${profile.skills.length} skills · CV on file`
                : "Upload CV to complete"}
            </span>
            <Link
              href="/candidate/profile-setup"
              className="shrink-0 font-semibold text-brand hover:text-brand-hover"
            >
              Manage
            </Link>
          </div>
        </Card>

        {/* Applications Count Card */}
        <Card variant="default" padding="md" className="flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Applications
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-ink">
                {recentAppsQuery.isPending ? "—" : totalApplications}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <FileText className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
            <span className="text-ink-secondary">
              {totalApplications === 1
                ? "1 submitted application"
                : `${totalApplications} submitted applications`}
            </span>
            <Link
              href="/candidate/applications"
              className="shrink-0 font-semibold text-brand hover:text-brand-hover"
            >
              View all
            </Link>
          </div>
        </Card>

        {/* Unread Notifications Card */}
        <Card variant="default" padding="md" className="flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Unread Notifications
              </p>
              <p className="mt-2 font-display text-2xl font-bold text-ink">
                {notificationsQuery.isPending ? "—" : unreadCount}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Bell className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
            <span className="text-ink-secondary">
              {unreadCount > 0 ? `${unreadCount} awaiting review` : "All caught up"}
            </span>
            <Link
              href="/candidate/notifications"
              className="shrink-0 font-semibold text-brand hover:text-brand-hover"
            >
              Open inbox
            </Link>
          </div>
        </Card>
      </div>

      {/* Main Content Split: Recent Applications + Recent Notifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Applications */}
        <Card variant="default" padding="lg" className="min-w-0 lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>Your latest submitted job applications and statuses.</CardDescription>
            </div>
            <Link
              href="/candidate/applications"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"
            >
              <span>All applications</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent>
            {recentAppsQuery.isPending ? (
              <LoadingState
                title="Loading applications..."
                description="Fetching your recent application activity."
                className="border-0 py-8"
              />
            ) : recentAppsQuery.isError ? (
              <ErrorState
                title="Unable to load applications"
                description={
                  recentAppsQuery.error instanceof ApiError
                    ? recentAppsQuery.error.message
                    : "Please try again."
                }
                onRetry={() => void recentAppsQuery.refetch()}
              />
            ) : recentApplications.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5 text-brand" />}
                title="No applications yet"
                description="Explore published roles on Hirely and start applying when you find a great match."
                action={
                  <Link
                    href="/candidate/jobs"
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    Browse Open Jobs
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {recentApplications.map((app) => {
                  const job = getApplicationJob(app);
                  const company = getApplicationCompany(app);

                  return (
                    <li key={app._id} className="py-3.5 first:pt-0 last:pb-0">
                      <Link
                        href={`/candidate/applications/${app._id}`}
                        className="group flex flex-col gap-2.5 rounded-xl p-2 -mx-2 transition-colors hover:bg-surface-subtle sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink transition-colors group-hover:text-brand">
                            {job?.title ?? "Job position"}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                              {company?.companyName ?? "Company"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                              Applied {formatDate(app.appliedAt)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <ApplicationStatusBadge status={app.status} />
                          <ArrowRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent Notifications */}
        <Card variant="default" padding="lg" className="min-w-0 lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Notifications</CardTitle>
              <CardDescription>Latest updates across your applications.</CardDescription>
            </div>
            {unreadCount > 0 ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={markAllMutation.isPending}
                isLoading={markAllMutation.isPending}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  markAllMutation.mutate();
                }}
                leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
                className="h-8 px-2.5 text-xs"
              >
                Read all
              </Button>
            ) : null}
          </CardHeader>

          <CardContent>
            {notificationsQuery.isPending ? (
              <LoadingState
                title="Loading notifications..."
                description="Checking your latest alerts."
                className="border-0 py-8"
              />
            ) : notificationsQuery.isError ? (
              <ErrorState
                title="Unable to load notifications"
                description={
                  notificationsQuery.error instanceof ApiError
                    ? notificationsQuery.error.message
                    : "Please try again."
                }
                onRetry={() => void notificationsQuery.refetch()}
              />
            ) : recentNotifications.length === 0 ? (
              <EmptyState
                icon={<Bell className="h-5 w-5 text-ink-muted" />}
                title="No notifications yet"
                description="Status updates and interview notices will appear here."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-line">
                {recentNotifications.map((item) => (
                  <li key={item._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-2.5">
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
                          onClick={() => void handleOpenNotification(item)}
                          className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 rounded cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-ink hover:text-brand">
                            {item.title}
                          </p>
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
                          aria-label="Mark as read"
                          disabled={markReadMutation.isPending}
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            markReadMutation.mutate(item._id);
                          }}
                          className="shrink-0 rounded-lg p-1 text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 border-t border-line pt-3 text-center">
              <Link
                href="/candidate/notifications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"
              >
                <span>Open all notifications</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
