"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  Plus,
  RotateCcw,
  Search,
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
import { JobStatusBadge } from "@/features/company/components/job-status-badge";
import {
  companyJobsQueryKeys,
  fetchCompanyJobs,
} from "@/features/company/services/company-jobs.service";
import {
  JOB_STATUSES,
  JOB_STATUS_LABELS,
  type JobStatus,
} from "@/features/company/types/company.types";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/features/jobs/types/job.types";
import { formatDate, formatLocation } from "@/utils/format";

export function CompanyJobsListView() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [departmentInput, setDepartmentInput] = useState("");
  const [debouncedDepartment, setDebouncedDepartment] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatus | "">("");
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setDebouncedDepartment(departmentInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, departmentInput]);

  const query = useQuery({
    queryKey: companyJobsQueryKeys.list({
      search: debouncedSearch || undefined,
      department: debouncedDepartment || undefined,
      status: statusFilter || undefined,
      page,
      limit,
    }),
    queryFn: () =>
      fetchCompanyJobs({
        search: debouncedSearch || undefined,
        department: debouncedDepartment || undefined,
        status: statusFilter || undefined,
        page,
        limit,
      }),
    placeholderData: keepPreviousData,
  });

  const isMissingCompanyProfile =
    query.isError && query.error instanceof ApiError && query.error.status === 400;

  if (isMissingCompanyProfile) {
    return (
      <EmptyState
        icon={<Building2 className="h-5 w-5 text-brand" />}
        title="Create your company profile first"
        description={query.error.message}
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

  const jobs = query.data?.jobs ?? [];
  const summary = query.data?.summary;
  const pagination = query.data?.pagination;
  const hasFilters = Boolean(searchInput.trim() || departmentInput.trim() || statusFilter);

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setDepartmentInput("");
    setDebouncedDepartment("");
    setStatusFilter("");
    setPage(1);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header + Summary */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              Job Positions
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Create drafts, publish open roles, and manage applicants for each position.
            </p>
          </div>

          <Link
            href="/company/jobs/new"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            <Plus className="h-4 w-4" />
            <span>Create Job</span>
          </Link>
        </div>

        {summary ? (
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-5">
            <div className="rounded-xl border border-line bg-surface-subtle/60 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Published
              </p>
              <p className="mt-1 font-display text-xl font-bold text-accent-hover">
                {summary.activePositions}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle/60 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Drafts
              </p>
              <p className="mt-1 font-display text-xl font-bold text-amber-700">
                {summary.draftPositions}
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface-subtle/60 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Closed
              </p>
              <p className="mt-1 font-display text-xl font-bold text-ink">
                {summary.closedPositions}
              </p>
            </div>
          </div>
        ) : null}

        {/* Filters */}
        <div className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <Input
              aria-label="Search jobs by title"
              placeholder="Search by job title..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              leftAdornment={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="sm:col-span-3">
            <Input
              aria-label="Filter by department"
              placeholder="Department (exact)"
              value={departmentInput}
              onChange={(e) => setDepartmentInput(e.target.value)}
            />
          </div>

          <div className="sm:col-span-3">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as JobStatus | "");
                setPage(1);
              }}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand"
            >
              <option value="">All statuses</option>
              {JOB_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {JOB_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center sm:col-span-1">
            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                aria-label="Reset filters"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Results */}
      {query.isPending ? (
        <LoadingState title="Loading company jobs..." description="Fetching your job positions." />
      ) : query.isError ? (
        <ErrorState
          title="Unable to load jobs"
          description={
            query.error instanceof ApiError ? query.error.message : "Please try again."
          }
          onRetry={() => void query.refetch()}
        />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5 text-brand" />}
          title={hasFilters ? "No matching jobs" : "No job positions yet"}
          description={
            hasFilters
              ? "Try clearing your search or status filter."
              : "Create your first job draft and publish it to start receiving applications."
          }
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Link
                href="/company/jobs/new"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Create First Job
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-3.5">
          {jobs.map((job) => (
            <Link
              key={job._id}
              href={`/company/jobs/${job._id}`}
              className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
            >
              <Card variant="interactive" padding="lg">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <JobStatusBadge status={job.status} />
                      <Badge variant="neutral">{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
                      <Badge variant="neutral">{WORK_MODE_LABELS[job.workMode]}</Badge>
                    </div>

                    <h2 className="truncate font-display text-lg font-bold text-ink">
                      {job.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                      <span>{job.department}</span>
                      {job.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                          {formatLocation(job.location)}
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <Calendar className="h-3.5 w-3.5" />
                        Created {formatDate(job.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand">
                    <span>Manage role</span>
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {pagination ? (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          pageSize={pagination.limit}
          onPageChange={setPage}
          disabled={query.isFetching}
        />
      ) : null}
    </motion.div>
  );
}
