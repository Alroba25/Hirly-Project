"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  FileText,
  MapPin,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Badge,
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
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
} from "@/features/applications/types/application.types";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import { JobStatusBadge } from "@/features/company/components/job-status-badge";

const ApplicationsTrendChart = dynamic(
  () =>
    import("@/features/company/components/applications-trend-chart").then(
      (mod) => mod.ApplicationsTrendChart,
    ),
  {
    loading: () => (
      <div className="h-55 w-full animate-pulse rounded-xl bg-surface-subtle" />
    ),
  },
);
import {
  companyAnalyticsQueryKeys,
  fetchCompanyDashboardAnalytics,
} from "@/features/company/services/company-analytics.service";
import {
  companyApplicationsQueryKeys,
  fetchCompanyApplications,
} from "@/features/company/services/company-applications.service";
import {
  companyJobsQueryKeys,
  fetchCompanyJobs,
} from "@/features/company/services/company-jobs.service";
import {
  companyProfileQueryKeys,
  fetchCompanyProfile,
} from "@/features/company/services/company-profile.service";
import { useCompanyLogoObjectUrl } from "@/features/company/hooks/use-company-logo-object-url";
import { formatDate, formatLocation } from "@/utils/format";

export function CompanyDashboard() {
  const { user } = useAuth();

  const profileQuery = useQuery({
    queryKey: companyProfileQueryKeys.detail(),
    queryFn: fetchCompanyProfile,
    staleTime: 60 * 1000,
  });

  const hasCompanyProfile = Boolean(profileQuery.data);
  const logoObjectUrl = useCompanyLogoObjectUrl(profileQuery.data?.logo?.uploadedAt ?? null);

  const analyticsQuery = useQuery({
    queryKey: companyAnalyticsQueryKeys.dashboard(),
    queryFn: fetchCompanyDashboardAnalytics,
    enabled: hasCompanyProfile,
    staleTime: 30 * 1000,
  });

  const recentJobsQuery = useQuery({
    queryKey: companyJobsQueryKeys.list({ page: 1, limit: 5 }),
    queryFn: () => fetchCompanyJobs({ page: 1, limit: 5 }),
    enabled: hasCompanyProfile,
    staleTime: 30 * 1000,
  });

  const recentAppsQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.list({ page: 1, limit: 5 }),
    queryFn: () => fetchCompanyApplications({ page: 1, limit: 5 }),
    enabled: hasCompanyProfile,
    staleTime: 30 * 1000,
  });

  if (profileQuery.isPending) {
    return (
      <LoadingState
        title="Loading company console..."
        description="Fetching your company profile and hiring metrics."
      />
    );
  }

  if (profileQuery.isError) {
    return (
      <ErrorState
        title="Unable to load company console"
        description={
          profileQuery.error instanceof ApiError
            ? profileQuery.error.message
            : "Please try again in a moment."
        }
        onRetry={() => void profileQuery.refetch()}
      />
    );
  }

  const profile = profileQuery.data;

  // When a newly registered company has not created its CompanyProfile yet:
  if (!profile) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-6"
      >
        <div className="rounded-2xl border border-line bg-surface p-7 shadow-card">
          <Badge variant="brand" dot>
            Company Console
          </Badge>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Welcome to Hirely
            {user?.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
            Set up your company profile to publish open roles, receive candidate
            applications, generate CV-based AI interview questions, and unlock
            dashboard hiring analytics.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/company/profile"
              className={buttonClasses({ variant: "primary", size: "lg" })}
            >
              <Building2 className="h-4 w-4" />
              <span>Set Up Company Profile</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </motion.div>
    );
  }

  const analytics = analyticsQuery.data ?? null;
  const overview = analytics?.overview;
  const aiScreening = analytics?.aiScreening;
  const pipeline = analytics?.pipeline;
  const recentJobs = recentJobsQuery.data?.jobs ?? [];
  const recentApps = recentAppsQuery.data?.applications ?? [];

  const jobCountMap = new Map<string, number>();
  for (const item of analytics?.jobPerformance ?? []) {
    jobCountMap.set(String(item.jobId), item.applicationCount);
  }

  const totalPipelineApps = overview?.totalApplications ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Company Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-card sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand/6 blur-3xl"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface-subtle text-brand">
              {logoObjectUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={logoObjectUrl}
                  alt={`${profile.companyName} logo`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-6 w-6" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={profile.isProfileComplete ? "accent" : "warning"}
                  dot
                >
                  {profile.isProfileComplete
                    ? "Profile Complete"
                    : "Profile Incomplete"}
                </Badge>
                <span className="text-xs font-medium text-ink-muted">
                  {profile.industry}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                  <MapPin className="h-3 w-3" />
                  {formatLocation(profile.location)}
                </span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {profile.companyName}
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Manage open roles, review incoming candidates, and monitor your
                hiring pipeline.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/company/jobs/new"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Plus className="h-4 w-4" />
              <span>Create Job</span>
            </Link>
            <Link
              href="/company/jobs"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <span>Manage Jobs</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Overview Grid (Strictly from GET /company/analytics/dashboard) */}
      {analyticsQuery.isPending ? (
        <LoadingState
          title="Loading dashboard analytics..."
          description="Aggregating job, application, and AI screening metrics."
        />
      ) : analyticsQuery.isError ? (
        <ErrorState
          title="Unable to load dashboard analytics"
          description={
            analyticsQuery.error instanceof ApiError
              ? analyticsQuery.error.message
              : "Please try again."
          }
          onRetry={() => void analyticsQuery.refetch()}
        />
      ) : overview && aiScreening ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card padding="md" className="flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Published Jobs
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {overview.activePublishedJobs}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-hover">
                  <Briefcase className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 border-t border-line pt-2.5 text-xs text-ink-secondary">
                {overview.draftJobs} draft · {overview.closedJobs} closed
              </p>
            </Card>

            <Card padding="md" className="flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Total Applications
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {overview.totalApplications}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Users className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 border-t border-line pt-2.5 text-xs text-ink-secondary">
                {overview.applicationsThisMonth} received this month
              </p>
            </Card>

            <Card padding="md" className="flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    AI Screenings
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {aiScreening.completed}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Sparkles className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 border-t border-line pt-2.5 text-xs text-ink-secondary">
                {aiScreening.pendingOrProcessing} in queue ·{" "}
                {aiScreening.failed} failed
              </p>
            </Card>

            <Card padding="md" className="flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Avg. AI Score
                  </p>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">
                    {aiScreening.averageOverallScore !== null
                      ? `${aiScreening.averageOverallScore}`
                      : "—"}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-hover">
                  <BarChart3 className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 border-t border-line pt-2.5 text-xs text-ink-secondary">
                {aiScreening.averageOverallScore !== null
                  ? "Across completed screenings"
                  : "No scored screenings yet"}
              </p>
            </Card>
          </div>

          {/* Pipeline Breakdown */}
          {pipeline ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Candidate Pipeline Overview</CardTitle>
                <CardDescription>
                  Live distribution of candidate applications across hiring
                  stages.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {APPLICATION_STATUSES.map((status) => {
                    const count = pipeline[status] ?? 0;
                    const pct =
                      totalPipelineApps > 0
                        ? Math.round((count / totalPipelineApps) * 100)
                        : 0;

                    return (
                      <div
                        key={status}
                        className="rounded-xl border border-line bg-surface-subtle/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-medium text-ink-secondary">
                            {APPLICATION_STATUS_LABELS[status]}
                          </span>
                          <span className="font-mono text-sm font-bold text-ink">
                            {count}
                          </span>
                        </div>
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-canvas">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-brand transition-all"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* 30-Day Applications Trend Chart */}
          {analytics ? (
            <ApplicationsTrendChart trend={analytics.applicationsTrend} />
          ) : null}
        </>
      ) : null}

      {/* Recent Jobs & Recent Applications */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Jobs */}
        <Card padding="lg" className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Jobs</CardTitle>
              <CardDescription>
                Latest job positions across your company.
              </CardDescription>
            </div>
            <Link
              href="/company/jobs"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"
            >
              <span>All jobs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent>
            {recentJobsQuery.isPending ? (
              <LoadingState title="Loading jobs..." className="border-0 py-8" />
            ) : recentJobs.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-5 w-5 text-brand" />}
                title="No jobs created yet"
                description="Create your first job draft and publish it when ready."
                action={
                  <Link
                    href="/company/jobs/new"
                    className={buttonClasses({
                      variant: "primary",
                      size: "sm",
                    })}
                  >
                    Create Job
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {recentJobs.map((job) => {
                  const applicantCount = jobCountMap.get(job._id) ?? 0;
                  return (
                    <li key={job._id} className="py-3.5 first:pt-0 last:pb-0">
                      <Link
                        href={`/company/jobs/${job._id}`}
                        className="group flex items-center justify-between gap-3 rounded-xl p-2 -mx-2 transition-colors hover:bg-surface-subtle"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink group-hover:text-brand">
                            {job.title}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {job.department} · {applicantCount}{" "}
                            {applicantCount === 1 ? "applicant" : "applicants"}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <JobStatusBadge status={job.status} />
                          <ArrowRight className="h-4 w-4 text-ink-muted group-hover:text-brand" />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent Applications */}
        <Card padding="lg" className="lg:col-span-6">
          <CardHeader className="flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>
                Newest candidates who applied to your open roles.
              </CardDescription>
            </div>
            <Link
              href="/company/applications"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"
            >
              <span>All applicants</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>

          <CardContent>
            {recentAppsQuery.isPending ? (
              <LoadingState
                title="Loading applications..."
                className="border-0 py-8"
              />
            ) : recentApps.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-5 w-5 text-ink-muted" />}
                title="No applications yet"
                description="Once candidates apply to your published jobs, they will appear here."
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-line">
                {recentApps.map((app) => {
                  const jobObj =
                    typeof app.job === "object" && app.job !== null
                      ? app.job
                      : null;

                  return (
                    <li key={app._id} className="py-3.5 first:pt-0 last:pb-0">
                      <Link
                        href={`/company/applications/${app._id}`}
                        className="group flex items-center justify-between gap-3 rounded-xl p-2 -mx-2 transition-colors hover:bg-surface-subtle"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink group-hover:text-brand">
                            {app.candidateSnapshot.fullName}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-ink-secondary">
                            <span className="truncate">
                              {jobObj?.title ?? "Role"}
                            </span>
                            <span className="inline-flex items-center gap-1 text-ink-muted">
                              <Calendar className="h-3 w-3" />
                              {formatDate(app.appliedAt)}
                            </span>
                          </div>
                        </div>

                        <ApplicationStatusBadge status={app.status} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
