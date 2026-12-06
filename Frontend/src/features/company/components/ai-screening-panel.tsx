"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Quote,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  type BadgeVariant,
} from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { AiScreeningStatusBadge } from "@/features/interviews/components/interview-status-badge";
import { companyAnalyticsQueryKeys } from "@/features/company/services/company-analytics.service";
import {
  companyApplicationsQueryKeys,
  fetchCompanyApplicationScreening,
  startCompanyApplicationScreening,
} from "@/features/company/services/company-applications.service";
import {
  SCREENING_RECOMMENDATION_LABELS,
  type ScreeningRecommendation,
} from "@/features/company/types/company.types";
import { formatDateTime } from "@/utils/format";
import { cn } from "@/utils/cn";

const RECOMMENDATION_VARIANTS: Record<ScreeningRecommendation, BadgeVariant> = {
  strong_match: "accent",
  good_match: "brand",
  partial_match: "warning",
  weak_match: "danger",
  insufficient_data: "neutral",
};

function ScoreBar({ label, score }: { label: string; score: number }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const barTone =
    clamped >= 75 ? "bg-accent" : clamped >= 50 ? "bg-brand" : "bg-warning";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-ink-secondary">{label}</span>
        <span className="font-mono font-bold text-ink">{clamped}/100</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-canvas">
        <div
          style={{ width: `${clamped}%` }}
          className={cn("h-full rounded-full transition-all", barTone)}
        />
      </div>
    </div>
  );
}

export interface AiScreeningPanelProps {
  applicationId: string;
  hasSubmittedVideo: boolean;
}

export function AiScreeningPanel({
  applicationId,
  hasSubmittedVideo,
}: AiScreeningPanelProps) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  const screeningQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.screening(applicationId),
    queryFn: () => fetchCompanyApplicationScreening(applicationId),
    staleTime: 15 * 1000,
    refetchInterval: (q) => {
      if (q.state.error instanceof ApiError && q.state.error.status === 429) {
        return false;
      }
      const current = q.state.data;
      if (current && (current.status === "pending" || current.status === "processing")) {
        return 15_000;
      }
      return false;
    },
  });

  const startMutation = useMutation({
    mutationFn: () => startCompanyApplicationScreening(applicationId),
    onSuccess: (result) => {
      setActionError(null);
      queryClient.setQueryData(
        companyApplicationsQueryKeys.screening(applicationId),
        result.screening,
      );
      void queryClient.invalidateQueries({
        queryKey: companyApplicationsQueryKeys.interview(applicationId),
      });
      void queryClient.invalidateQueries({ queryKey: companyAnalyticsQueryKeys.all });
    },
    onError: (error) => {
      setActionError(
        error instanceof ApiError
          ? error.message
          : "Unable to start AI screening right now.",
      );
    },
  });

  if (screeningQuery.isPending) {
    return (
      <Card padding="lg">
        <div className="flex items-center gap-2.5 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          Loading AI screening status...
        </div>
      </Card>
    );
  }

  if (screeningQuery.isError) {
    return (
      <Card padding="lg">
        <div className="flex items-start gap-2.5 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {screeningQuery.error instanceof ApiError
              ? screeningQuery.error.message
              : "Unable to load AI screening record."}
          </span>
        </div>
      </Card>
    );
  }

  const screening = screeningQuery.data;

  return (
    <Card padding="lg">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>AI Screening Evaluation</CardTitle>
                {screening ? <AiScreeningStatusBadge status={screening.status} /> : null}
              </div>
              <CardDescription>
                Evidence-based evaluation grounded in the candidate&apos;s micro-interview and CV
                snapshot.
              </CardDescription>
            </div>
          </div>

          {!screening && hasSubmittedVideo ? (
            <Button
              size="sm"
              isLoading={startMutation.isPending}
              disabled={startMutation.isPending}
              onClick={() => startMutation.mutate()}
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            >
              Run AI Screening
            </Button>
          ) : null}

          {screening?.status === "failed" ? (
            <Button
              variant="outline"
              size="sm"
              isLoading={startMutation.isPending}
              disabled={startMutation.isPending}
              onClick={() => startMutation.mutate()}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Retry AI Screening
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {actionError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-soft px-4 py-3 text-xs font-medium text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <span>{actionError}</span>
          </div>
        ) : null}

        {/* Case 1: Not started yet */}
        {!screening ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 p-5 text-sm text-ink-secondary">
            {hasSubmittedVideo
              ? "The candidate has submitted their micro-interview video. Click \"Run AI Screening\" to queue automated transcription and rubric evaluation."
              : "AI screening becomes available once the candidate submits their video micro-interview."}
          </div>
        ) : screening.status === "pending" || screening.status === "processing" ? (
          /* Case 2: Pending / Processing */
          <div className="rounded-xl border border-brand-border bg-brand-soft/50 p-5">
            <div className="flex items-start gap-3">
              <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-brand" />
              <div>
                <p className="text-sm font-semibold text-ink">
                  {screening.status === "pending"
                    ? "AI screening is queued"
                    : "AI screening is currently processing"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Transcribing the interview video and evaluating responses against the job
                  requirements. This panel refreshes automatically every few seconds.
                </p>
                <p className="mt-2 font-mono text-[11px] text-ink-muted">
                  Attempt {screening.attempts} of {screening.maxAttempts}
                </p>
              </div>
            </div>
          </div>
        ) : screening.status === "failed" ? (
          /* Case 3: Failed */
          <div className="rounded-xl border border-red-200 bg-danger-soft/70 p-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <div>
                <p className="text-sm font-semibold text-red-800">AI screening failed</p>
                {screening.lastError ? (
                  <p className="mt-1 text-xs text-red-700">{screening.lastError}</p>
                ) : null}
                <p className="mt-1.5 text-xs text-ink-secondary">
                  Attempts used: {screening.attempts} / {screening.maxAttempts}. You can retry
                  screening above or review the video directly.
                </p>
              </div>
            </div>
          </div>
        ) : screening.summary ? (
          /* Case 4: Completed with real summary */
          <div className="space-y-6">
            {/* Scores + Recommendation */}
            <div className="grid gap-4 rounded-2xl border border-line bg-surface-subtle/60 p-5 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Overall Score
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {screening.summary.overallScore}
                  <span className="text-base font-medium text-ink-muted">/100</span>
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Job Fit Score
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-brand">
                  {screening.summary.jobFitScore}
                  <span className="text-base font-medium text-ink-muted">/100</span>
                </p>
              </div>

              <div className="flex flex-col justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Recommendation
                </p>
                <div className="mt-2">
                  <Badge
                    variant={RECOMMENDATION_VARIANTS[screening.summary.recommendation]}
                    dot
                    className="px-3 py-1 text-xs"
                  >
                    {SCREENING_RECOMMENDATION_LABELS[screening.summary.recommendation]}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Summary Explanations */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-surface p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Overall Explanation
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {screening.summary.overallExplanation}
                </p>
              </div>

              <div className="rounded-xl border border-line bg-surface p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Job Alignment Summary
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {screening.summary.jobAlignmentSummary}
                </p>
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-accent-border/70 bg-accent-soft/35 p-4">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent-hover">
                  <ThumbsUp className="h-3.5 w-3.5" />
                  Strengths
                </h3>
                {screening.summary.strengths.length > 0 ? (
                  <ul className="mt-2.5 space-y-1.5 text-xs text-ink">
                    {screening.summary.strengths.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-ink-muted">None listed.</p>
                )}
              </div>

              <div className="rounded-xl border border-amber-200 bg-warning-soft/50 p-4">
                <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800">
                  <ThumbsDown className="h-3.5 w-3.5" />
                  Areas of Concern / Weaknesses
                </h3>
                {screening.summary.weaknesses.length > 0 ? (
                  <ul className="mt-2.5 space-y-1.5 text-xs text-ink">
                    {screening.summary.weaknesses.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-ink-muted">None listed.</p>
                )}
              </div>
            </div>

            {/* Demonstrated vs Missing Skills */}
            {screening.summary.demonstratedSkills.length > 0 ||
            screening.summary.missingOrWeakSkills.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {screening.summary.demonstratedSkills.length > 0 ? (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Demonstrated Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {screening.summary.demonstratedSkills.map((skill) => (
                        <Badge key={skill} variant="accent">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {screening.summary.missingOrWeakSkills.length > 0 ? (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Missing or Weak Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {screening.summary.missingOrWeakSkills.map((skill) => (
                        <Badge key={skill} variant="warning">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Per-Question Evaluations */}
            {screening.questionEvaluations.length > 0 ? (
              <div className="space-y-3 border-t border-line pt-5">
                <h3 className="font-display text-sm font-semibold text-ink">
                  Question-by-Question Evaluation
                </h3>

                <div className="space-y-3">
                  {[...screening.questionEvaluations]
                    .sort((a, b) => a.order - b.order)
                    .map((ev) => (
                      <div
                        key={ev.order}
                        className="rounded-2xl border border-line bg-surface-subtle/50 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">
                              {ev.order}
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-ink">{ev.questionText}</p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <Badge variant={ev.answered ? "accent" : "danger"}>
                                  {ev.answered ? "Answered" : "Not Answered"}
                                </Badge>
                                {ev.focusSkill ? (
                                  <Badge variant="neutral">Focus: {ev.focusSkill}</Badge>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <span className="rounded-xl border border-line bg-surface px-3 py-1 font-mono text-sm font-bold text-ink">
                            {ev.overallQuestionScore}/100
                          </span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3">
                          <ScoreBar label="Relevance" score={ev.relevanceScore} />
                          <ScoreBar label="Completeness" score={ev.completenessScore} />
                          <ScoreBar label="Clarity" score={ev.clarityScore} />
                        </div>

                        {ev.feedback ? (
                          <p className="text-xs leading-relaxed text-ink-secondary">
                            {ev.feedback}
                          </p>
                        ) : null}

                        {ev.evidenceQuotes.length > 0 ? (
                          <div className="space-y-1.5 rounded-xl border border-line bg-surface p-3">
                            <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-brand">
                              <Quote className="h-3 w-3" />
                              Evidence Quotes
                            </p>
                            {ev.evidenceQuotes.map((quote, idx) => (
                              <blockquote
                                key={idx}
                                className="border-l-2 border-brand/40 pl-2.5 text-xs italic text-ink-secondary"
                              >
                                &ldquo;{quote}&rdquo;
                              </blockquote>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                </div>
              </div>
            ) : null}

            {/* Collapsible Full Transcript */}
            {screening.fullTranscript ? (
              <div className="border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setShowTranscript((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-brand hover:text-brand-hover cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{showTranscript ? "Hide Full Transcript" : "Show Full Transcript"}</span>
                  {showTranscript ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>

                {showTranscript ? (
                  <div className="mt-3 max-h-72 overflow-y-auto whitespace-pre-line rounded-xl border border-line bg-surface-subtle p-4 text-xs leading-relaxed text-ink-secondary">
                    {screening.fullTranscript}
                  </div>
                ) : null}
              </div>
            ) : null}

            {screening.screeningMeta?.completedAt ? (
              <p className="text-[11px] text-ink-muted">
                Completed {formatDateTime(screening.screeningMeta.completedAt)}
                {screening.screeningMeta.evaluationModel
                  ? ` · Model: ${screening.screeningMeta.evaluationModel}`
                  : ""}
              </p>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
