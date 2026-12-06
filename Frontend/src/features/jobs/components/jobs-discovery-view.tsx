"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  DollarSign,
  Filter,
  Loader2,
  MapPin,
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
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { EXPERIENCE_RANGE_OPTIONS, type ExperienceRange } from "@/features/candidate/types/candidate-profile.types";
import { CompanyLogoAvatar } from "@/features/jobs/components/company-logo-avatar";
import {
  fetchPublicJobs,
  publicJobsQueryKeys,
} from "@/features/jobs/services/public-jobs.service";
import {
  EMPLOYMENT_TYPES,
  EMPLOYMENT_TYPE_LABELS,
  PUBLIC_JOB_SORTS,
  PUBLIC_JOB_SORT_LABELS,
  WORK_MODES,
  WORK_MODE_LABELS,
  getPublicJobCompany,
  type EmploymentType,
  type PublicJobSort,
  type PublicJobsQueryParams,
  type WorkMode,
} from "@/features/jobs/types/job.types";
import { formatDate, formatLocation, formatSalaryRange } from "@/utils/format";

export function JobsDiscoveryView() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">("");
  const [workMode, setWorkMode] = useState<WorkMode | "">("");
  const [experienceRange, setExperienceRange] = useState<ExperienceRange | "">("");
  const [cityInput, setCityInput] = useState("");
  const [debouncedCity, setDebouncedCity] = useState("");
  const [countryInput, setCountryInput] = useState("");
  const [debouncedCountry, setDebouncedCountry] = useState("");
  const [sort, setSort] = useState<PublicJobSort>("newest");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(true);

  const limit = 10;
  const didMountRef = useRef(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setDebouncedCity(cityInput.trim());
      setDebouncedCountry(countryInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, cityInput, countryInput]);

  const queryParams: PublicJobsQueryParams = {
    search: debouncedSearch || undefined,
    employmentType: employmentType || undefined,
    workMode: workMode || undefined,
    experienceRange: experienceRange || undefined,
    city: debouncedCity || undefined,
    country: debouncedCountry || undefined,
    sort,
    page,
    limit,
  };

  const jobsQuery = useQuery({
    queryKey: publicJobsQueryKeys.list(queryParams),
    queryFn: ({ signal }) => fetchPublicJobs(queryParams, signal),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      employmentType ||
      workMode ||
      experienceRange ||
      cityInput.trim() ||
      countryInput.trim() ||
      sort !== "newest",
  );

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setEmploymentType("");
    setWorkMode("");
    setExperienceRange("");
    setCityInput("");
    setDebouncedCity("");
    setCountryInput("");
    setDebouncedCountry("");
    setSort("newest");
    setPage(1);
  };

  const jobs = jobsQuery.data?.jobs ?? [];
  const pagination = jobsQuery.data?.pagination;

  const selectClassName =
    "h-11 w-full min-w-0 truncate rounded-xl border border-line bg-surface px-3.5 text-sm text-ink transition-colors hover:border-brand/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand cursor-pointer";

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
                Browse Open Jobs
              </h1>
              {pagination ? (
                <Badge variant="brand">
                  {pagination.total} {pagination.total === 1 ? "role" : "roles"}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-ink-secondary">
              Search published roles by keyword, work mode, employment type,
              experience level, and location.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters((prev) => !prev)}
              leftIcon={<Filter className="h-3.5 w-3.5" />}
            >
              {showFilters ? "Hide Filters" : "Show Filters"}
            </Button>
            {hasActiveFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {/* Search & Sort Row */}
        <div className="mt-5 grid gap-3 sm:grid-cols-12">
          <div className="min-w-0 sm:col-span-8">
            <Input
              aria-label="Search jobs by keyword"
              placeholder="Search by job title, skills, or description..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              leftAdornment={<Search className="h-4 w-4" />}
            />
          </div>

          <div className="min-w-0 sm:col-span-4">
            <select
              aria-label="Sort jobs"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as PublicJobSort);
                setPage(1);
              }}
              className={selectClassName}
            >
              {PUBLIC_JOB_SORTS.map((option) => (
                <option key={option} value={option}>
                  Sort: {PUBLIC_JOB_SORT_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Expandable Filter Grid */}
        {showFilters ? (
          <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <div className="min-w-0">
              <select
                aria-label="Filter by employment type"
                value={employmentType}
                onChange={(event) => {
                  setEmploymentType(event.target.value as EmploymentType | "");
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="">All employment types</option>
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {EMPLOYMENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <select
                aria-label="Filter by work mode"
                value={workMode}
                onChange={(event) => {
                  setWorkMode(event.target.value as WorkMode | "");
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="">All work modes</option>
                {WORK_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {WORK_MODE_LABELS[mode]}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <select
                aria-label="Filter by experience range"
                value={experienceRange}
                onChange={(event) => {
                  setExperienceRange(
                    event.target.value as ExperienceRange | "",
                  );
                  setPage(1);
                }}
                className={selectClassName}
              >
                <option value="">All experience levels</option>
                {EXPERIENCE_RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0">
              <Input
                aria-label="Filter by city"
                placeholder="City (exact)"
                value={cityInput}
                onChange={(event) => setCityInput(event.target.value)}
              />
            </div>

            <div className="min-w-0">
              <Input
                aria-label="Filter by country"
                placeholder="Country (exact)"
                value={countryInput}
                onChange={(event) => setCountryInput(event.target.value)}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Results container with stable min-height to prevent scroll jump */}
      <div className="min-h-90 min-w-0 space-y-4">
        {jobsQuery.isFetching && !jobsQuery.isPending ? (
          <div className="flex items-center gap-2 text-xs font-medium text-brand">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Updating results...</span>
          </div>
        ) : null}
        {jobsQuery.isPending ? (
          <LoadingState
            title="Loading open positions..."
            description="Fetching published roles from Hirely."
          />
        ) : jobsQuery.isError ? (
          <ErrorState
            title="Unable to load jobs"
            description={
              jobsQuery.error instanceof ApiError
                ? jobsQuery.error.message
                : "Please try again in a moment."
            }
            onRetry={() => void jobsQuery.refetch()}
          />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-5 w-5 text-brand" />}
            title={
              hasActiveFilters
                ? "No matching jobs found"
                : "No published jobs available yet"
            }
            description={
              hasActiveFilters
                ? "Try broadening your search keywords or clearing one or more filters."
                : "Published roles from companies will appear here as soon as they go live."
            }
            action={
              hasActiveFilters ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                >
                  Clear all filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => {
              const company = getPublicJobCompany(job);

              return (
                <Link
                  key={job._id}
                  href={`/candidate/jobs/${job._id}`}
                  className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35"
                >
                  <Card variant="interactive" padding="lg">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <CompanyLogoAvatar
                          company={company}
                          size="md"
                          className="mt-0.5"
                        />
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="brand">
                              {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
                            </Badge>
                            <Badge variant="accent">
                              {WORK_MODE_LABELS[job.workMode]}
                            </Badge>
                            {job.experienceRange ? (
                              <Badge variant="neutral">
                                {job.experienceRange} yrs
                              </Badge>
                            ) : null}
                            {job.department ? (
                              <span className="text-xs font-medium text-ink-muted">
                                {job.department}
                              </span>
                            ) : null}
                          </div>

                          <h2 className="font-display text-lg font-bold text-ink">
                            {job.title}
                          </h2>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                            <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                              <Building2 className="h-3.5 w-3.5 text-ink-muted" />
                              {company?.companyName ?? "Company"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                              {formatLocation(job.location)}
                            </span>
                            {job.salary ? (
                              <span className="inline-flex items-center gap-1 font-medium text-accent-hover">
                                <DollarSign className="h-3.5 w-3.5" />
                                {formatSalaryRange(job.salary)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-xs font-semibold text-brand sm:self-center">
                        <span>View details</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>

                    {job.skills.length > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
                        {job.skills.slice(0, 6).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary"
                          >
                            {skill}
                          </span>
                        ))}
                        {job.skills.length > 6 ? (
                          <span className="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-muted">
                            +{job.skills.length - 6} more
                          </span>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                      {job.publishedAt ? (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Published {formatDate(job.publishedAt)}
                        </span>
                      ) : null}
                      {job.applicationDeadline ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Apply by {formatDate(job.applicationDeadline)}
                        </span>
                      ) : null}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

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
          disabled={jobsQuery.isFetching}
        />
      ) : null}
    </div>
  );
}
