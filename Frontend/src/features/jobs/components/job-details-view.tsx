"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  Globe,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  ErrorState,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { useAuth } from "@/providers/auth-provider";
import {
  applyToJob,
  candidateApplicationsQueryKeys,
  fetchCandidateApplications,
} from "@/features/applications/services/candidate-applications.service";
import {
  getApplicationJob,
  type CandidateApplication,
} from "@/features/applications/types/application.types";
import { CompanyLogoAvatar } from "@/features/jobs/components/company-logo-avatar";
import {
  fetchPublicJobById,
  publicJobsQueryKeys,
} from "@/features/jobs/services/public-jobs.service";
import {
  EMPLOYMENT_TYPE_LABELS,
  WORK_MODE_LABELS,
  getPublicJobCompany,
} from "@/features/jobs/types/job.types";
import { notificationsQueryKeys } from "@/features/notifications/services/notifications.service";
import { formatDate, formatLocation, formatSalaryRange } from "@/utils/format";
import { cn } from "@/utils/cn";

const MAX_COVER_NOTE_LENGTH = 2000;

export function JobDetailsView({ jobId }: { jobId: string }) {
  const queryClient = useQueryClient();
  const { profileCompleted } = useAuth();

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverNote, setCoverNote] = useState("");
  const [applyError, setApplyError] = useState<string | null>(null);
  const [submittedApplication, setSubmittedApplication] = useState<CandidateApplication | null>(
    null,
  );
  const [renderedAt] = useState(() => Date.now());

  const jobQuery = useQuery({
    queryKey: publicJobsQueryKeys.detail(jobId),
    queryFn: () => fetchPublicJobById(jobId),
  });

  // Check recent candidate applications to surface already-applied state immediately.
  const myApplicationsQuery = useQuery({
    queryKey: candidateApplicationsQueryKeys.list({ page: 1, limit: 50 }),
    queryFn: () => fetchCandidateApplications({ page: 1, limit: 50 }),
  });

  const existingApplication =
    submittedApplication ??
    myApplicationsQuery.data?.applications.find((app) => {
      const appJob = getApplicationJob(app);
      const appJobId = appJob ? appJob._id : app.job;
      return appJobId === jobId;
    }) ??
    null;

  const applyMutation = useMutation({
    mutationFn: (note: string) => applyToJob(jobId, { coverNote: note }),
    onSuccess: (application) => {
      setSubmittedApplication(application);
      setApplyError(null);
      void queryClient.invalidateQueries({ queryKey: candidateApplicationsQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: publicJobsQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKeys.all });
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        setApplyError(error.message);
      } else {
        setApplyError("Unable to submit your application right now. Please try again.");
      }
    },
  });

  const handleOpenApplyModal = () => {
    setApplyError(null);
    setApplyModalOpen(true);
  };

  const handleCloseApplyModal = () => {
    if (applyMutation.isPending) return;
    setApplyModalOpen(false);
    setApplyError(null);
  };

  const handleSubmitApplication = () => {
    if (applyMutation.isPending) return;
    const trimmed = coverNote.trim();
    if (trimmed.length > MAX_COVER_NOTE_LENGTH) {
      setApplyError(`Cover note must not exceed ${MAX_COVER_NOTE_LENGTH} characters.`);
      return;
    }
    setApplyError(null);
    applyMutation.mutate(trimmed);
  };

  if (jobQuery.isPending) {
    return (
      <LoadingState
        title="Loading job details..."
        description="Fetching role specifications and company information."
      />
    );
  }

  if (jobQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          href="/candidate/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Jobs
        </Link>

        <ErrorState
          title="Unable to load job details"
          description={
            jobQuery.error instanceof ApiError
              ? jobQuery.error.message
              : "This job position could not be found."
          }
          onRetry={() => void jobQuery.refetch()}
        />
      </div>
    );
  }

  const job = jobQuery.data;
  const company = getPublicJobCompany(job);
  const isDeadlinePassed = Boolean(
    job.applicationDeadline && new Date(job.applicationDeadline).getTime() <= renderedAt,
  );
  const isJobClosed = job.status !== "published";
  const canApply = !isDeadlinePassed && !isJobClosed && !existingApplication;
  const remainingChars = MAX_COVER_NOTE_LENGTH - coverNote.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <Link
        href="/candidate/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Browse Jobs
      </Link>

      {/* Top Job Header Card */}
      <Card variant="elevated" padding="lg">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <CompanyLogoAvatar company={company} size="lg" className="mt-0.5" />
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
                <Badge variant="accent">{WORK_MODE_LABELS[job.workMode]}</Badge>
                {job.experienceRange ? (
                  <Badge variant="neutral">{job.experienceRange} years experience</Badge>
                ) : null}
                {existingApplication ? (
                  <Badge variant="accent" dot>
                    Applied
                  </Badge>
                ) : null}
                {isDeadlinePassed ? <Badge variant="danger">Deadline passed</Badge> : null}
                {isJobClosed ? <Badge variant="danger">No longer accepting applications</Badge> : null}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {job.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-secondary">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <Building2 className="h-4 w-4 text-brand" />
                  {company?.companyName ?? "Company"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-ink-muted" />
                  {job.department}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-ink-muted" />
                  {formatLocation(job.location)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-ink-muted">
                {job.salary ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-accent-hover">
                    <DollarSign className="h-3.5 w-3.5" />
                    {formatSalaryRange(job.salary)}
                  </span>
                ) : null}
                {job.publishedAt ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Published {formatDate(job.publishedAt)}
                  </span>
                ) : null}
                {job.applicationDeadline ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Application deadline: {formatDate(job.applicationDeadline)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
            {existingApplication ? (
              <Link
                href={`/candidate/applications/${existingApplication._id}`}
                className={buttonClasses({ variant: "accent", size: "lg" })}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>View Your Application</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Button
                size="lg"
                disabled={!canApply}
                onClick={handleOpenApplyModal}
                leftIcon={<Send className="h-4 w-4" />}
              >
                {isDeadlinePassed || isJobClosed
                  ? "Applications Closed"
                  : "Apply for this Role"}
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Main Content + Company Sidebar */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {job.description ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>About the Role</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-ink-secondary">
                  {job.description}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {job.responsibilities.length > 0 ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Key Responsibilities</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {job.responsibilities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {job.requirements.length > 0 ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Requirements</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {job.requirements.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {job.skills.length > 0 ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Required &amp; Preferred Skills</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-brand-border/80 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Company Details Column */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          {company ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>About {company.companyName}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {company.description ? (
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {company.description}
                  </p>
                ) : null}

                <dl className="space-y-2.5 border-t border-line pt-4 text-xs">
                  {company.industry ? (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-muted">Industry</dt>
                      <dd className="font-semibold text-ink text-right">{company.industry}</dd>
                    </div>
                  ) : null}
                  {company.companySize ? (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="inline-flex items-center gap-1 text-ink-muted">
                        <Users className="h-3.5 w-3.5" />
                        Team size
                      </dt>
                      <dd className="font-semibold text-ink text-right">{company.companySize}</dd>
                    </div>
                  ) : null}
                  {company.location ? (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-muted">Headquarters</dt>
                      <dd className="font-semibold text-ink text-right">
                        {formatLocation(company.location)}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {company.websiteUrl || company.linkedinUrl ? (
                  <div className="flex flex-col gap-2 border-t border-line pt-4">
                    {company.websiteUrl ? (
                      <a
                        href={company.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:bg-surface-subtle"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-brand" />
                          Company Website
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                      </a>
                    ) : null}
                    {company.linkedinUrl ? (
                      <a
                        href={company.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand/40 hover:bg-surface-subtle"
                      >
                        <span>LinkedIn Profile</span>
                        <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      {/* Real Apply Dialog */}
      <Dialog
        open={applyModalOpen}
        onClose={handleCloseApplyModal}
        title={submittedApplication ? "Application submitted" : `Apply for ${job.title}`}
        description={company ? `${company.companyName} · ${job.department}` : job.department}
        size="md"
        footer={
          submittedApplication ? (
            <>
              <Button variant="outline" size="sm" onClick={handleCloseApplyModal}>
                Stay on Job Page
              </Button>
              <Link
                href={`/candidate/applications/${submittedApplication._id}`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <span>View Application</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={applyMutation.isPending}
                onClick={handleCloseApplyModal}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                isLoading={applyMutation.isPending}
                disabled={applyMutation.isPending || remainingChars < 0}
                onClick={handleSubmitApplication}
                leftIcon={<Send className="h-3.5 w-3.5" />}
              >
                {applyMutation.isPending ? "Submitting..." : "Submit Application"}
              </Button>
            </>
          )
        }
      >
        {submittedApplication ? (
          <div className="rounded-xl border border-accent-border bg-accent-soft/70 p-4 text-sm text-ink">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="font-semibold text-ink">Your application has been received.</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  A snapshot of your candidate profile and CV was attached to this application.
                  You&apos;ll be notified as soon as the hiring team updates your status or prepares
                  your micro-interview questions.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {profileCompleted === false ? (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-warning-soft p-3.5 text-xs text-amber-900"
              >
                <p className="font-semibold">Complete your profile and CV first</p>
                <p className="mt-1 leading-relaxed">
                  Hirely requires a complete candidate profile and uploaded CV before submitting a
                  job application.
                </p>
                <Link
                  href="/candidate/profile-setup"
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-hover"
                >
                  <span>Go to Profile Setup</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : null}

            {applyError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-soft px-3.5 py-3 text-xs font-medium text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <div>
                  <p>{applyError}</p>
                  {applyError.toLowerCase().includes("profile") ||
                  applyError.toLowerCase().includes("cv") ? (
                    <Link
                      href="/candidate/profile-setup"
                      className="mt-1.5 inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                    >
                      Complete Profile &amp; CV
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="apply-cover-note" className="text-sm font-medium text-ink">
                  Cover note <span className="text-xs font-normal text-ink-muted">(Optional)</span>
                </label>
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    remainingChars < 0 ? "font-semibold text-danger" : "text-ink-muted",
                  )}
                >
                  {coverNote.length} / {MAX_COVER_NOTE_LENGTH}
                </span>
              </div>

              <textarea
                id="apply-cover-note"
                rows={5}
                value={coverNote}
                disabled={applyMutation.isPending}
                onChange={(event) => {
                  setCoverNote(event.target.value);
                  if (applyError) setApplyError(null);
                }}
                placeholder="Share a brief note about why this role is a strong fit for your background..."
                className={cn(
                  "w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/80",
                  "transition-colors duration-150 resize-y",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand",
                  "disabled:cursor-not-allowed disabled:bg-surface-subtle",
                  remainingChars < 0 ? "border-danger" : "border-line hover:border-line-strong",
                )}
              />
              <p className="text-xs text-ink-muted">
                Your current candidate profile and uploaded CV will be attached automatically as a
                snapshot.
              </p>
            </div>
          </div>
        )}
      </Dialog>
    </motion.div>
  );
}
