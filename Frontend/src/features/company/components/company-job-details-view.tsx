"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  Edit3,
  Lock,
  MapPin,
  RotateCcw,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  EmptyState,
  ErrorState,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import { ApplicantQuestionsPanel } from "@/features/company/components/applicant-questions-panel";
import { CompanyJobForm } from "@/features/company/components/company-job-form";
import { JobStatusBadge } from "@/features/company/components/job-status-badge";
import { companyAnalyticsQueryKeys } from "@/features/company/services/company-analytics.service";
import {
  companyApplicationsQueryKeys,
  fetchCompanyApplications,
} from "@/features/company/services/company-applications.service";
import {
  closeCompanyJob,
  companyJobsQueryKeys,
  fetchCompanyJobById,
  publishCompanyJob,
  reopenCompanyJob,
  updateCompanyJob,
} from "@/features/company/services/company-jobs.service";
import type { CreateCompanyJobPayload } from "@/features/company/types/company.types";
import { publicJobsQueryKeys } from "@/features/jobs/services/public-jobs.service";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/features/jobs/types/job.types";
import { formatDate, formatLocation, formatSalaryRange } from "@/utils/format";

type LifecycleAction = "publish" | "close" | "reopen";

export function CompanyJobDetailsView({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [confirmAction, setConfirmAction] = useState<LifecycleAction | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);

  const jobQuery = useQuery({
    queryKey: companyJobsQueryKeys.detail(jobId),
    queryFn: () => fetchCompanyJobById(jobId),
  });

  const applicantsQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.list({ jobId, page: 1, limit: 25 }),
    queryFn: () => fetchCompanyApplications({ jobId, page: 1, limit: 25 }),
    enabled: jobQuery.isSuccess,
  });

  const invalidateJobCaches = () => {
    void queryClient.invalidateQueries({ queryKey: companyJobsQueryKeys.all });
    void queryClient.invalidateQueries({ queryKey: companyAnalyticsQueryKeys.all });
    void queryClient.invalidateQueries({ queryKey: publicJobsQueryKeys.all });
  };

  const lifecycleMutation = useMutation({
    mutationFn: async (action: LifecycleAction) => {
      if (action === "publish") return publishCompanyJob(jobId);
      if (action === "close") return closeCompanyJob(jobId);
      return reopenCompanyJob(jobId);
    },
    onSuccess: (updatedJob, action) => {
      queryClient.setQueryData(companyJobsQueryKeys.detail(jobId), updatedJob);
      invalidateJobCaches();
      setConfirmAction(null);
      setActionError(null);
      setActionSuccess(
        action === "publish"
          ? "Job published successfully and is now visible to candidates."
          : action === "close"
            ? "Job closed. It is no longer accepting new applications."
            : "Job reopened successfully.",
      );
    },
    onError: (error) => {
      setConfirmAction(null);
      setActionSuccess(null);
      setActionError(
        error instanceof ApiError ? error.message : "Unable to update job status.",
      );
    },
  });

  const handleUpdateJob = async (payload: CreateCompanyJobPayload) => {
    const updated = await updateCompanyJob(jobId, payload);
    queryClient.setQueryData(companyJobsQueryKeys.detail(jobId), updated);
    invalidateJobCaches();
    setIsEditing(false);
    setActionError(null);
    setActionSuccess("Job position updated successfully.");
  };

  if (jobQuery.isPending) {
    return (
      <LoadingState
        title="Loading job management..."
        description="Fetching job specifications and applicant records."
      />
    );
  }

  if (jobQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          href="/company/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Jobs
        </Link>
        <ErrorState
          title="Unable to load job"
          description={
            jobQuery.error instanceof ApiError ? jobQuery.error.message : "Job not found."
          }
          onRetry={() => void jobQuery.refetch()}
        />
      </div>
    );
  }

  const job = jobQuery.data;
  const applicants = applicantsQuery.data?.applications ?? [];

  const confirmCopy: Record<LifecycleAction, { title: string; body: string; cta: string }> = {
    publish: {
      title: "Publish this job position?",
      body: "Once published, candidates can discover and apply to this role on Hirely.",
      cta: "Publish Job",
    },
    close: {
      title: "Close this job position?",
      body: "Closing stops new applications and hides this role from public job discovery. You can reopen it later.",
      cta: "Close Job",
    },
    reopen: {
      title: "Reopen this job position?",
      body: "Reopening returns the job to active status so you can edit it or accept applications again.",
      cta: "Reopen Job",
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <Link
        href="/company/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Jobs
      </Link>

      {actionError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-danger-soft px-4 py-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {actionSuccess ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-accent-border bg-accent-soft px-4 py-3.5 text-sm text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>{actionSuccess}</span>
        </div>
      ) : null}

      {/* Header + Lifecycle Controls */}
      <Card variant="elevated" padding="lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <JobStatusBadge status={job.status} />
              <Badge variant="brand">{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
              <Badge variant="accent">{WORK_MODE_LABELS[job.workMode]}</Badge>
              {job.experienceRange ? (
                <Badge variant="neutral">{job.experienceRange} yrs</Badge>
              ) : null}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {job.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
              <span className="font-medium text-ink">{job.department}</span>
              {job.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                  {formatLocation(job.location)}
                </span>
              ) : null}
              {job.salary ? (
                <span className="inline-flex items-center gap-1 font-medium text-accent-hover">
                  <DollarSign className="h-3.5 w-3.5" />
                  {formatSalaryRange(job.salary)}{" "}
                  {!job.salary.isVisible ? "(Hidden from candidates)" : ""}
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Created {formatDate(job.createdAt)}
              </span>
              {job.publishedAt ? <span>Published {formatDate(job.publishedAt)}</span> : null}
              {job.applicationDeadline ? (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Deadline {formatDate(job.applicationDeadline)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {job.status !== "closed" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsEditing((prev) => !prev);
                  setActionError(null);
                  setActionSuccess(null);
                }}
                leftIcon={<Edit3 className="h-3.5 w-3.5" />}
              >
                {isEditing ? "Cancel Edit" : "Edit Job"}
              </Button>
            ) : null}

            {job.status === "draft" ? (
              <Button
                size="sm"
                onClick={() => setConfirmAction("publish")}
                leftIcon={<Send className="h-3.5 w-3.5" />}
              >
                Publish Job
              </Button>
            ) : null}

            {job.status === "published" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmAction("close")}
                leftIcon={<Lock className="h-3.5 w-3.5" />}
              >
                Close Job
              </Button>
            ) : null}

            {job.status === "closed" ? (
              <Button
                size="sm"
                onClick={() => setConfirmAction("reopen")}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reopen Job
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Edit Mode or Read-Only Job Details */}
      {isEditing ? (
        <CompanyJobForm
          initialJob={job}
          submitLabel="Save Job Changes"
          onCancel={() => setIsEditing(false)}
          onSubmitPayload={handleUpdateJob}
        />
      ) : (
        <div className="space-y-6">
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Role Specifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {job.description ? (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Description
                  </h3>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                    {job.description}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  No description added yet. Add a description before publishing.
                </p>
              )}

              {job.responsibilities.length > 0 ? (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Responsibilities
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                    {job.responsibilities.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {job.requirements.length > 0 ? (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Requirements
                  </h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-secondary">
                    {job.requirements.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {job.skills.length > 0 ? (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Skills
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-brand-border/80 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Applicants & AI Interview Question Generation */}
          <Card padding="lg">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Applicants &amp; AI Interview Questions</CardTitle>
                  <CardDescription>
                    Generate CV-based AI interview questions for each applicant on this role.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge variant="brand">
                    <Users className="h-3 w-3" />
                    {applicantsQuery.data?.pagination.total ?? 0} applicants
                  </Badge>
                  <Link
                    href={`/company/applications?jobId=${encodeURIComponent(jobId)}`}
                    className={buttonClasses({ variant: "outline", size: "sm" })}
                  >
                    <span>View all applicants</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {applicantsQuery.isPending ? (
                <LoadingState
                  title="Loading applicants..."
                  description="Fetching candidate applications for this position."
                  className="border-0 py-8"
                />
              ) : applicantsQuery.isError ? (
                <ErrorState
                  title="Unable to load applicants"
                  description={
                    applicantsQuery.error instanceof ApiError
                      ? applicantsQuery.error.message
                      : "Please try again."
                  }
                  onRetry={() => void applicantsQuery.refetch()}
                />
              ) : applicants.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-5 w-5 text-ink-muted" />}
                  title="No applicants yet"
                  description={
                    job.status === "draft"
                      ? "Publish this job so candidates can discover and apply to it."
                      : "Candidates who apply to this role will appear here so you can generate AI interview questions."
                  }
                  className="py-8"
                />
              ) : (
                <ul className="divide-y divide-line">
                  {applicants.map((app) => {
                    const isExpanded = expandedAppId === app._id;
                    const isTerminal =
                      app.status === "rejected" ||
                      app.status === "hired" ||
                      app.status === "withdrawn";

                    return (
                      <li key={app._id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/company/applications/${app._id}`}
                                className="text-sm font-semibold text-ink transition-colors hover:text-brand"
                              >
                                {app.candidateSnapshot.fullName}
                              </Link>
                              <ApplicationStatusBadge status={app.status} />
                            </div>
                            <p className="mt-1 text-xs text-ink-secondary">
                              {app.candidateSnapshot.primaryJobTitle} ·{" "}
                              {app.candidateSnapshot.experienceRange} yrs · Applied{" "}
                              {formatDate(app.appliedAt)}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/company/applications/${app._id}`}
                              className={buttonClasses({ variant: "outline", size: "sm" })}
                            >
                              Review Applicant
                            </Link>
                            <Button
                              variant={isExpanded ? "outline" : "secondary"}
                              size="sm"
                              onClick={() =>
                                setExpandedAppId((prev) => (prev === app._id ? null : app._id))
                              }
                              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                              rightIcon={
                                isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                )
                              }
                            >
                              AI Questions
                            </Button>
                          </div>
                        </div>

                        {isExpanded ? (
                          <ApplicantQuestionsPanel
                            applicationId={app._id}
                            isTerminalStatus={isTerminal}
                          />
                        ) : null}
                      </li>
                    );
                  })}
                  {applicantsQuery.data &&
                  applicantsQuery.data.pagination.total > applicants.length ? (
                    <li className="pt-4">
                      <div className="flex flex-col items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle px-4 py-3 text-xs sm:flex-row">
                        <span className="text-ink-secondary">
                          Showing {applicants.length} of {applicantsQuery.data.pagination.total}{" "}
                          applicants for this position.
                        </span>
                        <Link
                          href={`/company/applications?jobId=${encodeURIComponent(jobId)}`}
                          className="inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-hover"
                        >
                          <span>View all applicants</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </li>
                  ) : null}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lifecycle Confirmation Dialog */}
      <Dialog
        open={Boolean(confirmAction)}
        onClose={() => {
          if (!lifecycleMutation.isPending) setConfirmAction(null);
        }}
        title={confirmAction ? confirmCopy[confirmAction].title : ""}
        description={confirmAction ? confirmCopy[confirmAction].body : undefined}
        footer={
          confirmAction ? (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={lifecycleMutation.isPending}
                onClick={() => setConfirmAction(null)}
              >
                Cancel
              </Button>
              <Button
                variant={confirmAction === "close" ? "danger" : "primary"}
                size="sm"
                isLoading={lifecycleMutation.isPending}
                disabled={lifecycleMutation.isPending}
                onClick={() => lifecycleMutation.mutate(confirmAction)}
              >
                {confirmCopy[confirmAction].cta}
              </Button>
            </>
          ) : null
        }
      >
        <p className="text-xs text-ink-secondary">
          Position: <span className="font-semibold text-ink">{job.title}</span>
        </p>
      </Dialog>
    </motion.div>
  );
}
