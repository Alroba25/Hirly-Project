"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  FileText,
  MapPin,
  RotateCcw,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import {
  candidateApplicationsQueryKeys,
  fetchCandidateApplications,
} from "@/features/applications/services/candidate-applications.service";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  getApplicationCompany,
  getApplicationJob,
  type ApplicationStatus,
} from "@/features/applications/types/application.types";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/features/jobs/types/job.types";
import { formatDate, formatLocation } from "@/utils/format";

export function CandidateApplicationsView() {
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const query = useQuery({
    queryKey: candidateApplicationsQueryKeys.list({
      status: statusFilter || undefined,
      page,
      limit,
    }),
    queryFn: () =>
      fetchCandidateApplications({
        status: statusFilter || undefined,
        page,
        limit,
      }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const applications = query.data?.applications ?? [];
  const pagination = query.data?.pagination;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header + Status Filter */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              My Applications
            </h1>
            {pagination ? (
              <Badge variant="brand">
                {pagination.total} {pagination.total === 1 ? "total" : "total"}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Track the real-time status of every role you have applied to on Hirely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter applications by status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as ApplicationStatus | "");
              setPage(1);
            }}
            className="h-10 rounded-xl border border-line bg-surface px-3.5 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand"
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {APPLICATION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>

          {statusFilter ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatusFilter("");
                setPage(1);
              }}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {/* Applications List */}
      {query.isPending ? (
        <LoadingState
          title="Loading your applications..."
          description="Fetching your submitted applications and statuses."
        />
      ) : query.isError ? (
        <ErrorState
          title="Unable to load applications"
          description={
            query.error instanceof ApiError
              ? query.error.message
              : "Please try again in a moment."
          }
          onRetry={() => void query.refetch()}
        />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5 text-brand" />}
          title={statusFilter ? "No applications with this status" : "No applications submitted yet"}
          description={
            statusFilter
              ? "Try selecting a different status filter or clearing the filter."
              : "Start exploring open roles on Hirely and submit your first application."
          }
          action={
            statusFilter ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setStatusFilter("");
                  setPage(1);
                }}
              >
                Show all applications
              </Button>
            ) : (
              <Link
                href="/candidate/jobs"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <Briefcase className="h-4 w-4" />
                <span>Browse Open Jobs</span>
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-3.5">
          {applications.map((app) => {
            const job = getApplicationJob(app);
            const company = getApplicationCompany(app);

            return (
              <Link
                key={app._id}
                href={`/candidate/applications/${app._id}`}
                className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                <Card variant="interactive" padding="lg">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <ApplicationStatusBadge status={app.status} />
                        {job?.employmentType ? (
                          <Badge variant="neutral">
                            {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
                          </Badge>
                        ) : null}
                        {job?.workMode ? (
                          <Badge variant="neutral">{WORK_MODE_LABELS[job.workMode]}</Badge>
                        ) : null}
                      </div>

                      <h2 className="truncate font-display text-lg font-bold text-ink">
                        {job?.title ?? "Job position"}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                          {company?.companyName ?? "Company"}
                        </span>
                        {job?.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                            {formatLocation(job.location)}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-ink-muted" />
                          Submitted {formatDate(app.appliedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand">
                      <span>View details</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {pagination ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          pageSize={pagination.limit}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          disabled={query.isFetching}
        />
      ) : null}
    </motion.div>
  );
}
