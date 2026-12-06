"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, Clock, Loader2, Sparkles } from "lucide-react";
import { Badge, Button } from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import {
  companyApplicationsQueryKeys,
  fetchCompanyApplicationQuestions,
  generateCompanyApplicationQuestions,
} from "@/features/company/services/company-applications.service";
import {
  QUESTION_CATEGORY_LABELS,
  QUESTION_DIFFICULTY_LABELS,
} from "@/features/interviews/types/interview.types";
import { formatDateTime } from "@/utils/format";

export interface ApplicantQuestionsPanelProps {
  applicationId: string;
  isTerminalStatus: boolean;
}

export function ApplicantQuestionsPanel({
  applicationId,
  isTerminalStatus,
}: ApplicantQuestionsPanelProps) {
  const queryClient = useQueryClient();
  const [questionCount, setQuestionCount] = useState(5);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const questionsQuery = useQuery({
    queryKey: companyApplicationsQueryKeys.questions(applicationId),
    queryFn: () => fetchCompanyApplicationQuestions(applicationId),
    staleTime: 60 * 1000,
  });

  const generateMutation = useMutation({
    mutationFn: () => generateCompanyApplicationQuestions(applicationId, questionCount),
    onSuccess: (result) => {
      setErrorMessage(null);
      setStatusMessage(
        result.alreadyGenerated
          ? "Interview questions were already generated for this application."
          : "AI interview questions generated and candidate notified.",
      );
      queryClient.setQueryData(
        companyApplicationsQueryKeys.questions(applicationId),
        result.questionSet,
      );
      void queryClient.invalidateQueries({ queryKey: companyApplicationsQueryKeys.all });
    },
    onError: (error) => {
      setStatusMessage(null);
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to generate interview questions right now.",
      );
    },
  });

  if (questionsQuery.isPending) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-line bg-surface-subtle p-4 text-xs text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin text-brand" />
        Checking interview questions...
      </div>
    );
  }

  if (questionsQuery.isError) {
    return (
      <div className="rounded-xl border border-red-200 bg-danger-soft p-3.5 text-xs text-red-700">
        {questionsQuery.error instanceof ApiError
          ? questionsQuery.error.message
          : "Unable to load interview questions."}
      </div>
    );
  }

  const questionSet = questionsQuery.data;

  if (questionSet) {
    const ordered = [...questionSet.questions].sort((a, b) => a.order - b.order);

    return (
      <div className="space-y-3 rounded-xl border border-accent-border bg-accent-soft/35 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-accent" />
            <span className="text-xs font-semibold text-ink">
              {ordered.length} AI Interview Questions Generated
            </span>
          </div>
          <span className="font-mono text-[11px] text-ink-muted">
            {questionSet.generationMeta?.generatedAt
              ? formatDateTime(questionSet.generationMeta.generatedAt)
              : ""}
          </span>
        </div>

        {statusMessage ? (
          <p className="text-xs font-medium text-accent-hover">{statusMessage}</p>
        ) : null}

        <ol className="space-y-2">
          {ordered.map((q) => (
            <li
              key={q.order}
              className="rounded-lg border border-line bg-surface p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded bg-brand-soft font-mono text-[11px] font-bold text-brand">
                    {q.order}
                  </span>
                  <Badge variant="brand">{QUESTION_CATEGORY_LABELS[q.category]}</Badge>
                  <Badge variant="neutral">{QUESTION_DIFFICULTY_LABELS[q.difficulty]}</Badge>
                  {q.focusSkill ? (
                    <span className="text-[11px] text-ink-muted">Focus: {q.focusSkill}</span>
                  ) : null}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                  <Clock className="h-3 w-3" />
                  {Math.round(q.estimatedDurationSeconds / 60)}m
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-ink">{q.questionText}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface-subtle p-4">
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-danger-soft px-3 py-2 text-xs text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-ink">AI Interview Questions Not Generated</p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {isTerminalStatus
              ? "Question generation is unavailable for terminal application statuses."
              : "Generate tailored questions from this candidate's CV snapshot and job requirements."}
          </p>
        </div>

        {!isTerminalStatus ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Number of questions"
              value={questionCount}
              disabled={generateMutation.isPending}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink"
            >
              {[3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <option key={num} value={num}>
                  {num} questions
                </option>
              ))}
            </select>

            <Button
              size="sm"
              isLoading={generateMutation.isPending}
              disabled={generateMutation.isPending}
              onClick={() => {
                setErrorMessage(null);
                setStatusMessage(null);
                generateMutation.mutate();
              }}
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            >
              {generateMutation.isPending ? "Generating..." : "Generate AI Questions"}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
