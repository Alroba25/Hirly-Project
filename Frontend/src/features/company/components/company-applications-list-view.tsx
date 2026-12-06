"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Pagination,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from "@/features/applications/types/application.types";
import {
  companyApplicationsQueryKeys,
  fetchCompanyApplications,
} from "@/features/company/services/company-applications.service";
import {
  companyJobsQueryKeys,
  fetchCompanyJobs,
} from "@/features/company/services/company-jobs.service";
import { formatDate, formatLocation } from "@/utils/format";

export function CompanyApplicationsListView() {
  const searchParams = useSearchParams();
  const urlJobId = searchParams.get("jobId") ?? "";

  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const jobFilter = selectedJobId !== null ? selectedJobId : urlJobId;

  const jobsQuery = useQuery({
    queryKey: companyJobsQueryKeys.list({ page: 1, limit: 50 }),
    queryFn: () => fetchCompanyJobs({ page: 1, limit: 50 }),
  });

  const appsQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.list({
      jobId: jobFilter || undefined,
      status: statusFilter || undefined,
      page,
      limit,
    }),
    queryFn: () =>
      fetchCompanyApplications({
        jobId: jobFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit,
      }),
    placeholderData: keepPreviousData,
  });

  const isMissingProfile =
    appsQuery.isError && appsQuery.error instanceof ApiError && appsQuery.error.status === 400;

  const filteredApplications = useMemo(() => {
    const rawApplications = appsQuery.data?.applications ?? [];
    const term = searchInput.trim().toLowerCase();
    if (!term) return rawApplications;

    return rawApplications.filter((app) => {
      const jobTitle =
        typeof app.job === "object" && app.job !== null ? app.job.title.toLowerCase() : "";
      return (
        app.candidateSnapshot.fullName.toLowerCase().includes(term) ||
        app.candidateSnapshot.email.toLowerCase().includes(term) ||
        app.candidateSnapshot.primaryJobTitle.toLowerCase().includes(term) ||
        jobTitle.includes(term)
      );
    });
  }, [appsQuery.data?.applications, searchInput]);

  if (isMissingProfile) {
    return (
      <EmptyState
        icon={<Building2 className="h-5 w-5 text-brand" />}
        title="Create your company profile first"
        description={appsQuery.error.message}
        action={
          <Link
            href="/company/profile"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            Set Up Company Profile
          </Link>
        }
      />
    );
  }

  const pagination = appsQuery.data?.pagination;
  const companyJobs = jobsQuery.data?.jobs ?? [];
  const hasFilters = Boolean(jobFilter || statusFilter || searchInput.trim());

  const resetFilters = () => {
    setSelectedJobId("");
    setStatusFilter("");
    setSearchInput("");
    setPage(1);
  };

  const selectClass =
    "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header & Filters */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                Applicants
              </h1>
              {pagination ? (
                <Badge variant="brand">
                  {pagination.total} {pagination.total === 1 ? "applicant" : "applicants"}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Review candidate profiles, micro-interviews, AI screening reports, and update hiring
              statuses.
            </p>
          </div>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset Filters
            </Button>
          ) : null}
        </div>

        <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <Input
              aria-label="Filter loaded applicants by name, email, or title"
              placeholder="Filter current page by name or role..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              leftAdornment={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter by job position"
              value={jobFilter}
              onChange={(e) => {
                setSelectedJobId(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All jobs</option>
              {companyJobs.map((job) => (
                <option key={job._id} value={job._id}>
                  {job.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <select
              aria-label="Filter by application status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as ApplicationStatus | "");
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {APPLICATION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Applicants List */}
      {appsQuery.isPending ? (
        <LoadingState
          title="Loading applicants..."
          description="Fetching candidate applications across your open roles."
        />
      ) : appsQuery.isError ? (
        <ErrorState
          title="Unable to load applicants"
          description={
            appsQuery.error instanceof ApiError ? appsQuery.error.message : "Please try again."
          }
          onRetry={() => void appsQuery.refetch()}
        />
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5 text-brand" />}
          title={hasFilters ? "No matching applicants" : "No applications received yet"}
          description={
            hasFilters
              ? "Try clearing your job, status, or search filter."
              : "Once candidates apply to your published jobs, they will appear here for review."
          }
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Link
                href="/company/jobs"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Manage Jobs
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filteredApplications.map((app) => {
            const jobObj = typeof app.job === "object" && app.job !== null ? app.job : null;

            return (
              <Link
                key={app._id}
                href={`/company/applications/${app._id}`}
                className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
              >
                <Card variant="interactive" padding="lg">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <ApplicationStatusBadge status={app.status} />
                        <Badge variant="neutral">
                          {app.candidateSnapshot.experienceRange} yrs exp
                        </Badge>
                      </div>

                      <div>
                        <h2 className="truncate font-display text-lg font-bold text-ink">
                          {app.candidateSnapshot.fullName}
                        </h2>
                        <p className="text-xs text-ink-secondary">
                          {app.candidateSnapshot.primaryJobTitle} · {app.candidateSnapshot.email}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                          <Briefcase className="h-3.5 w-3.5 text-brand" />
                          {jobObj?.title ?? "Job position"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                          {formatLocation(app.candidateSnapshot.location)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-ink-muted">
                          <Calendar className="h-3.5 w-3.5" />
                          Applied {formatDate(app.appliedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand">
                      <span>Review Applicant</span>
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
          onPageChange={setPage}
          disabled={appsQuery.isFetching}
        />
      ) : null}
    </motion.div>
  );
}
