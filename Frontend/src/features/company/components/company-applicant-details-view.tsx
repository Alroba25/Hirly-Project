"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Link2,
  Mail,
  MapPin,
  Phone,
  Video,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ErrorState,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { AuthenticatedVideoPlayer } from "@/components/shared/authenticated-video-player";
import { ApiError } from "@/lib/api-error";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import { formatFileSize } from "@/features/candidate/schemas/candidate-profile.schema";
import { AiScreeningPanel } from "@/features/company/components/ai-screening-panel";
import { ApplicantQuestionsPanel } from "@/features/company/components/applicant-questions-panel";
import { ApplicationStatusManager } from "@/features/company/components/application-status-manager";
import {
  companyApplicationsQueryKeys,
  downloadCompanyApplicationCv,
  fetchCompanyApplicationById,
  fetchCompanyApplicationInterview,
  getCompanyInterviewVideoStreamUrl,
} from "@/features/company/services/company-applications.service";
import {
  AiScreeningStatusBadge,
  InterviewStatusBadge,
} from "@/features/interviews/components/interview-status-badge";
import { formatDate, formatDateTime, formatLocation } from "@/utils/format";

export function CompanyApplicantDetailsView({
  applicationId,
}: {
  applicationId: string;
}) {
  const [isDownloadingCv, setIsDownloadingCv] = useState(false);
  const [cvDownloadError, setCvDownloadError] = useState<string | null>(null);

  const appQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.detail(applicationId),
    queryFn: () => fetchCompanyApplicationById(applicationId),
  });

  const interviewQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.interview(applicationId),
    queryFn: () => fetchCompanyApplicationInterview(applicationId),
    enabled: appQuery.isSuccess,
  });

  if (appQuery.isPending) {
    return (
      <LoadingState
        title="Loading applicant review..."
        description="Fetching candidate profile, CV, interview, and screening status."
      />
    );
  }

  if (appQuery.isError) {
    return (
      <div className="space-y-4">
        <Link
          href="/company/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applicants
        </Link>
        <ErrorState
          title="Unable to load applicant"
          description={
            appQuery.error instanceof ApiError
              ? appQuery.error.message
              : "This application could not be found."
          }
          onRetry={() => void appQuery.refetch()}
        />
      </div>
    );
  }

  const application = appQuery.data;
  const snapshot = application.candidateSnapshot;
  const jobObj = typeof application.job === "object" && application.job !== null ? application.job : null;
  const jobId = jobObj ? jobObj._id : application.job;
  const interviewSession = interviewQuery.data ?? null;
  const hasSubmittedVideo = Boolean(
    interviewSession && interviewSession.status === "submitted" && interviewSession.video,
  );
  const isTerminal =
    application.status === "rejected" ||
    application.status === "hired" ||
    application.status === "withdrawn";

  const handleDownloadCv = async () => {
    if (!snapshot.cv || isDownloadingCv) return;
    setCvDownloadError(null);
    setIsDownloadingCv(true);
    try {
      await downloadCompanyApplicationCv(applicationId, snapshot.cv.originalName);
    } catch (error) {
      setCvDownloadError(
        error instanceof ApiError ? error.message : "Unable to download candidate CV.",
      );
    } finally {
      setIsDownloadingCv(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/company/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Applicants
        </Link>

        <Link
          href={`/company/jobs/${jobId}`}
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          <span>View Job Position</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Top Applicant Header + Status Controls */}
      <Card variant="elevated" padding="lg">
        <div className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <ApplicationStatusBadge status={application.status} />
                {interviewSession ? (
                  <>
                    <InterviewStatusBadge status={interviewSession.status} />
                    <AiScreeningStatusBadge status={interviewSession.aiScreeningStatus} />
                  </>
                ) : null}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {snapshot.fullName}
              </h1>

              <p className="text-sm font-medium text-ink-secondary">
                {snapshot.primaryJobTitle} · {snapshot.experienceRange} years experience
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <Briefcase className="h-3.5 w-3.5 text-brand" />
                  Applied for {jobObj?.title ?? "Job Position"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                  {formatLocation(snapshot.location)}
                </span>
                <span className="inline-flex items-center gap-1 text-ink-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDateTime(application.appliedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-line pt-4">
            <ApplicationStatusManager
              applicationId={applicationId}
              currentStatus={application.status}
              candidateName={snapshot.fullName}
            />
          </div>
        </div>
      </Card>

      {/* Main Review Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Main Column: AI Screening, Video Interview, Questions, Cover Note */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* AI Screening Results */}
          <AiScreeningPanel
            applicationId={applicationId}
            hasSubmittedVideo={hasSubmittedVideo}
          />

          {/* Micro-Interview Video Player */}
          <Card padding="lg">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Video className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>Micro-Interview Video</CardTitle>
                    <CardDescription>
                      Candidate&apos;s recorded asynchronous video response.
                    </CardDescription>
                  </div>
                </div>
                {interviewSession ? <InterviewStatusBadge status={interviewSession.status} /> : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {hasSubmittedVideo && interviewSession?.video ? (
                <>
                  <AuthenticatedVideoPlayer
                    streamUrl={getCompanyInterviewVideoStreamUrl(applicationId)}
                    fallbackApiPath={`/company/applications/${applicationId}/interview/video`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle px-4 py-2.5 text-xs text-ink-secondary">
                    <span className="truncate font-medium text-ink">
                      {interviewSession.video.originalName}
                    </span>
                    <span>
                      {formatFileSize(interviewSession.video.sizeBytes)}
                      {interviewSession.submittedAt
                        ? ` · Submitted ${formatDateTime(interviewSession.submittedAt)}`
                        : ""}
                    </span>
                  </div>
                </>
              ) : interviewSession?.status === "in_progress" ? (
                <div className="rounded-xl border border-brand-border bg-brand-soft/40 p-4 text-xs text-ink-secondary">
                  The candidate started their micro-interview session on{" "}
                  {formatDateTime(interviewSession.startedAt)}, but has not submitted their video
                  yet.
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 p-4 text-xs text-ink-secondary">
                  No micro-interview video has been submitted for this application yet.
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Interview Questions */}
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Interview Questions</CardTitle>
              <CardDescription>
                Generate or inspect the CV-based questions assigned to this candidate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApplicantQuestionsPanel
                applicationId={applicationId}
                isTerminalStatus={isTerminal}
              />
            </CardContent>
          </Card>

          {/* Cover Note */}
          {application.coverNote ? (
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Candidate Cover Note</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                  {application.coverNote}
                </p>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Right Sidebar: Candidate Profile, CV Download, Status History */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          {/* Candidate Contact & Skills */}
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Candidate Profile</CardTitle>
              <CardDescription>Captured from application snapshot.</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-ink-secondary">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  <span className="truncate font-medium text-ink">{snapshot.email}</span>
                </div>
                <div className="flex items-center gap-2 text-ink-secondary">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  <span className="font-medium text-ink">{snapshot.phoneNumber}</span>
                </div>
                <div className="flex items-center gap-2 text-ink-secondary">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  <span className="font-medium text-ink">{formatLocation(snapshot.location)}</span>
                </div>
              </dl>

              {snapshot.linkedinUrl || snapshot.websiteUrl ? (
                <div className="flex flex-col gap-2 border-t border-line pt-4">
                  {snapshot.linkedinUrl ? (
                    <a
                      href={snapshot.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:border-brand/40 hover:bg-surface-subtle"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5 text-brand" />
                        LinkedIn
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                    </a>
                  ) : null}
                  {snapshot.websiteUrl ? (
                    <a
                      href={snapshot.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:border-brand/40 hover:bg-surface-subtle"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5 text-brand" />
                        Portfolio / Website
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                    </a>
                  ) : null}
                </div>
              ) : null}

              {snapshot.skills.length > 0 ? (
                <div className="border-t border-line pt-4">
                  <p className="text-xs font-semibold text-ink">Skills ({snapshot.skills.length})</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {snapshot.skills.map((skill) => (
                      <Badge key={skill} variant="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Secure CV Download Card */}
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Resume / CV</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
              {snapshot.cv ? (
                <>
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

                  {cvDownloadError ? (
                    <p role="alert" className="inline-flex items-center gap-1.5 text-xs text-danger">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {cvDownloadError}
                    </p>
                  ) : null}

                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    isLoading={isDownloadingCv}
                    disabled={isDownloadingCv}
                    onClick={() => void handleDownloadCv()}
                    leftIcon={<Download className="h-3.5 w-3.5" />}
                  >
                    Download CV
                  </Button>
                </>
              ) : (
                <p className="text-xs text-ink-muted">No CV file is attached to this application.</p>
              )}
            </CardContent>
          </Card>

          {/* Status History Timeline */}
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Status History</CardTitle>
            </CardHeader>

            <CardContent>
              {application.statusHistory && application.statusHistory.length > 0 ? (
                <ol className="relative ml-2 space-y-4 border-l-2 border-line pl-4">
                  {application.statusHistory.map((entry, idx) => (
                    <li key={`${entry.status}-${idx}`} className="relative space-y-1">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[23px] top-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-brand"
                      />
                      <ApplicationStatusBadge status={entry.status} />
                      <p className="inline-flex items-center gap-1 text-[11px] text-ink-muted block">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(entry.changedAt)}
                      </p>
                      {entry.note ? (
                        <p className="rounded-lg bg-surface-subtle px-2.5 py-1.5 text-xs text-ink-secondary">
                          {entry.note}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-ink-muted">No status changes recorded yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
