"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  FileText,
  Loader2,
  MapPin,
  Video,
} from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import {
  candidateApplicationsQueryKeys,
  fetchCandidateApplicationById,
} from "@/features/applications/services/candidate-applications.service";
import {
  APPLICATION_STATUS_LABELS,
  getApplicationCompany,
  getApplicationJob,
} from "@/features/applications/types/application.types";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import {
  AiScreeningStatusBadge,
  InterviewStatusBadge,
} from "@/features/interviews/components/interview-status-badge";
import {
  candidateInterviewQueryKeys,
  fetchCandidateInterviewQuestions,
  fetchCandidateInterviewSession,
} from "@/features/interviews/services/candidate-interview.service";
import { EMPLOYMENT_TYPE_LABELS, WORK_MODE_LABELS } from "@/features/jobs/types/job.types";
import { formatFileSize } from "@/features/candidate/schemas/candidate-profile.schema";
import { formatDate, formatDateTime, formatLocation } from "@/utils/format";

export function CandidateApplicationDetailsView({
  applicationId,
}: {
  applicationId: string;
}) {
  const query = useQuery({
    queryKey: candidateApplicationsQueryKeys.detail(applicationId),
    queryFn: () => fetchCandidateApplicationById(applicationId),
  });

  const questionsQuery = useQuery({
    queryKey: candidateInterviewQueryKeys.questions(applicationId),
    queryFn: () => fetchCandidateInterviewQuestions(applicationId),
    enabled: query.isSuccess,
    staleTime: 60 * 1000,
  });

  const interviewQuery = useQuery({
    queryKey: candidateInterviewQueryKeys.session(applicationId),
    queryFn: () => fetchCandidateInterviewSession(applicationId),
    enabled: query.isSuccess,
    staleTime: 15 * 1000,
    refetchInterval: (q) => {
      if (q.state.error instanceof ApiError && q.state.error.status === 429) {
        return false;
      }
      const current = q.state.data;
      if (
        current &&
        current.status === "submitted" &&
        (current.aiScreeningStatus === "pending" || current.aiScreeningStatus === "processing")
      ) {
        return 15_000;
      }
      return false;
    },
  });

  if (query.isPending) {
    return (
      <LoadingState
        title="Loading application details..."
        description="Fetching your application timeline and submitted snapshot."
      />
    );
  }

  if (query.isError) {
    return (
      <div className="space-y-4">
        <Link
          href="/candidate/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Applications
        </Link>

        <ErrorState
          title="Unable to load application"
          description={
            query.error instanceof ApiError
              ? query.error.message
              : "This application could not be found."
          }
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  }

  const application = query.data;
  const job = getApplicationJob(application);
  const company = getApplicationCompany(application);
  const snapshot = application.candidateSnapshot;
  const questionSet = questionsQuery.data ?? null;
  const interviewSession = interviewQuery.data ?? null;

  const isTerminalApplication =
    application.status === "rejected" ||
    application.status === "hired" ||
    application.status === "withdrawn";

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <Link
        href="/candidate/applications"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Applications
      </Link>

      {/* Top Application Summary */}
      <Card variant="elevated" padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <ApplicationStatusBadge status={application.status} />
              {job?.employmentType ? (
                <Badge variant="neutral">{EMPLOYMENT_TYPE_LABELS[job.employmentType]}</Badge>
              ) : null}
              {job?.workMode ? (
                <Badge variant="neutral">{WORK_MODE_LABELS[job.workMode]}</Badge>
              ) : null}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {job?.title ?? "Job position"}
            </h1>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Building2 className="h-4 w-4 text-brand" />
                {company?.companyName ?? "Company"}
              </span>
              {job?.department ? (
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-ink-muted" />
                  {job.department}
                </span>
              ) : null}
              {job?.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-ink-muted" />
                  {formatLocation(job.location)}
                </span>
              ) : null}
            </div>

            <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <Calendar className="h-3.5 w-3.5" />
              Submitted on {formatDateTime(application.appliedAt)}
            </p>
          </div>

          {job && job.status === "published" ? (
            <Link
              href={`/candidate/jobs/${job._id}`}
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              <span>View Job Posting</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
      </Card>

      {/* Micro-Interview Status Card */}
      <Card variant="default" padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Video className="h-5 w-5" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-ink">
                  Video Micro-Interview
                </h2>
                {interviewSession ? (
                  <>
                    <InterviewStatusBadge status={interviewSession.status} />
                    {interviewSession.status === "submitted" ? (
                      <AiScreeningStatusBadge status={interviewSession.aiScreeningStatus} />
                    ) : null}
                  </>
                ) : questionSet ? (
                  <Badge variant="brand" dot>
                    Questions Ready ({questionSet.questions.length})
                  </Badge>
                ) : null}
              </div>

              {questionsQuery.isPending || interviewQuery.isPending ? (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                  Checking interview status...
                </p>
              ) : interviewSession?.status === "submitted" ? (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Submitted on {formatDateTime(interviewSession.submittedAt)}.
                  {interviewSession.aiScreeningStatus === "pending" ||
                  interviewSession.aiScreeningStatus === "processing"
                    ? " Automated screening is in progress and updates automatically."
                    : interviewSession.aiScreeningStatus === "completed"
                      ? " Screening has completed and your interview is with the hiring team."
                      : interviewSession.aiScreeningStatus === "failed"
                        ? " Automated screening encountered an issue; your video remains stored for the hiring team."
                        : ""}
                </p>
              ) : interviewSession?.status === "in_progress" ? (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Session started on {formatDateTime(interviewSession.startedAt)}. Record and submit
                  your video response to complete the micro-interview.
                </p>
              ) : questionSet ? (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {questionSet.questions.length} tailored interview questions are ready. Start your
                  micro-interview when you have a quiet space and camera ready.
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Interview questions have not been generated by the hiring team yet. You&apos;ll be
                  notified once they are ready.
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0">
            {interviewSession?.status === "submitted" ? (
              <Link
                href={`/candidate/applications/${applicationId}/interview`}
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                <span>View Submitted Interview</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : interviewSession?.status === "in_progress" ? (
              <Link
                href={`/candidate/applications/${applicationId}/interview`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <span>Continue Micro-Interview</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : questionSet && !isTerminalApplication ? (
              <Link
                href={`/candidate/applications/${applicationId}/interview`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                <span>Start Micro-Interview</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Status History & Cover Note */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Status Timeline</CardTitle>
              <CardDescription>
                Recorded milestones for your application from submission onward.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {application.statusHistory.length === 0 ? (
                <p className="text-sm text-ink-secondary">
                  Current status: {APPLICATION_STATUS_LABELS[application.status]}
                </p>
              ) : (
                <ol className="relative space-y-5 border-l-2 border-line pl-5 ml-2">
                  {application.statusHistory.map((entry, idx) => (
                    <li key={`${entry.status}-${idx}`} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-surface bg-brand"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <ApplicationStatusBadge status={entry.status} />
                        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                          <Clock className="h-3 w-3" />
                          {formatDateTime(entry.changedAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {application.coverNote ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Submitted Cover Note</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {application.coverNote}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Candidate Snapshot Card */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Submitted Profile Snapshot</CardTitle>
              <CardDescription>
                The profile details and CV captured when you applied.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Role title</dt>
                  <dd className="font-semibold text-ink text-right">{snapshot.primaryJobTitle}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Experience</dt>
                  <dd className="font-semibold text-ink text-right">
                    {snapshot.experienceRange} years
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-ink-muted">Location</dt>
                  <dd className="font-semibold text-ink text-right">
                    {formatLocation(snapshot.location)}
                  </dd>
                </div>
              </dl>

              {snapshot.skills.length > 0 ? (
                <div className="border-t border-line pt-4">
                  <p className="text-xs font-semibold text-ink">Skills included</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {snapshot.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {snapshot.cv ? (
                <div className="rounded-xl border border-line bg-surface-subtle p-3.5">
                  <div className="flex items-start gap-2.5">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">
                        {snapshot.cv.originalName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {formatFileSize(snapshot.cv.sizeBytes)} · Uploaded{" "}
                        {formatDate(snapshot.cv.uploadedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
