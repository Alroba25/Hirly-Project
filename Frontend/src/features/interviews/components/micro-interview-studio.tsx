"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  UploadCloud,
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
  EmptyState,
  ErrorState,
  LoadingState,
  buttonClasses,
} from "@/components/ui";
import { AuthenticatedVideoPlayer } from "@/components/shared/authenticated-video-player";
import { ApiError } from "@/lib/api-error";
import {
  candidateApplicationsQueryKeys,
  fetchCandidateApplicationById,
} from "@/features/applications/services/candidate-applications.service";
import {
  getApplicationCompany,
  getApplicationJob,
} from "@/features/applications/types/application.types";
import { formatFileSize } from "@/features/candidate/schemas/candidate-profile.schema";
import {
  AiScreeningStatusBadge,
  InterviewStatusBadge,
} from "@/features/interviews/components/interview-status-badge";
import {
  buildUploadableVideoFile,
  candidateInterviewQueryKeys,
  fetchCandidateInterviewQuestions,
  fetchCandidateInterviewSession,
  getCandidateInterviewVideoStreamUrl,
  startCandidateInterviewSession,
  uploadCandidateInterviewVideo,
} from "@/features/interviews/services/candidate-interview.service";
import {
  QUESTION_CATEGORY_LABELS,
  QUESTION_DIFFICULTY_LABELS,
  VIDEO_MAX_SIZE_BYTES,
  VIDEO_MAX_SIZE_MB,
  type InterviewQuestionItem,
} from "@/features/interviews/types/interview.types";
import { notificationsQueryKeys } from "@/features/notifications/services/notifications.service";
import { formatDateTime } from "@/utils/format";
import { cn } from "@/utils/cn";

type RecorderPhase = "idle" | "camera_ready" | "recording" | "preview";

function pickSupportedRecorderMimeType(): string | undefined {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return undefined;
  }

  const preferred = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];

  return preferred.find((type) => MediaRecorder.isTypeSupported(type));
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatEstimatedMinutes(seconds: number): string {
  const mins = Math.round(seconds / 60);
  return mins <= 1 ? "~1 min" : `~${mins} mins`;
}

function describeMediaError(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
      return "Camera and microphone permissions were denied. Allow access in your browser settings and try again.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "No camera or microphone was detected on this device.";
    }
    if (error.name === "NotReadableError" || error.name === "TrackStartError") {
      return "Your camera or microphone is currently in use by another application.";
    }
  }
  return "Unable to access your camera and microphone. Please check device permissions and try again.";
}

export function MicroInterviewStudio({ applicationId }: { applicationId: string }) {
  const queryClient = useQueryClient();

  const [recorderPhase, setRecorderPhase] = useState<RecorderPhase>("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [activeQuestionOrder, setActiveQuestionOrder] = useState<number>(1);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // 1. Verify application ownership first via Backend.
  const applicationQuery = useQuery({
    queryKey: candidateApplicationsQueryKeys.detail(applicationId),
    queryFn: () => fetchCandidateApplicationById(applicationId),
  });

  const canLoadInterview = applicationQuery.isSuccess;

  // 2. Fetch candidate questions & interview session.
  const questionsQuery = useQuery({
    queryKey: candidateInterviewQueryKeys.questions(applicationId),
    queryFn: () => fetchCandidateInterviewQuestions(applicationId),
    enabled: canLoadInterview,
    staleTime: 60 * 1000,
  });

  const sessionQuery = useQuery({
    queryKey: candidateInterviewQueryKeys.session(applicationId),
    queryFn: () => fetchCandidateInterviewSession(applicationId),
    enabled: canLoadInterview,
    staleTime: 15 * 1000,
    refetchInterval: (query) => {
      if (query.state.error instanceof ApiError && query.state.error.status === 429) {
        return false;
      }
      const current = query.state.data;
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

  const startMutation = useMutation({
    mutationFn: () => startCandidateInterviewSession(applicationId),
    onSuccess: (data) => {
      queryClient.setQueryData(candidateInterviewQueryKeys.session(applicationId), data.session);
      void queryClient.invalidateQueries({
        queryKey: candidateInterviewQueryKeys.questions(applicationId),
      });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (blob: Blob) => {
      const file = buildUploadableVideoFile(blob);
      if (file.size > VIDEO_MAX_SIZE_BYTES) {
        throw new ApiError({
          message: `Recorded video (${formatFileSize(file.size)}) exceeds the ${VIDEO_MAX_SIZE_MB}MB limit. Please record a shorter response.`,
          status: 413,
          code: "VIDEO_TOO_LARGE",
        });
      }
      setUploadProgress(0);
      return uploadCandidateInterviewVideo(applicationId, file, setUploadProgress);
    },
    onSuccess: (updatedSession) => {
      setUploadError(null);
      setUploadProgress(0);
      queryClient.setQueryData(candidateInterviewQueryKeys.session(applicationId), updatedSession);
      void queryClient.invalidateQueries({ queryKey: candidateApplicationsQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKeys.all });
      setRecordedBlob(null);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setRecorderPhase("idle");
    },
    onError: (error) => {
      setUploadProgress(0);
      setUploadError(
        error instanceof ApiError
          ? error.message
          : "Unable to upload your interview video. Please try again.",
      );
    },
  });

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (liveVideoRef.current) {
      liveVideoRef.current.srcObject = null;
    }
  }, []);

  // Cleanup MediaStream and ObjectURL on unmount.
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      stopCameraStream();
    };
  }, [stopCameraStream]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Attach live stream to <video> whenever camera is active.
  useEffect(() => {
    if (
      (recorderPhase === "camera_ready" || recorderPhase === "recording") &&
      liveVideoRef.current &&
      streamRef.current
    ) {
      liveVideoRef.current.srcObject = streamRef.current;
    }
  }, [recorderPhase]);

  // Live recording timer.
  useEffect(() => {
    if (recorderPhase !== "recording") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [recorderPhase]);

  const handleEnableCamera = async () => {
    setCameraError(null);
    setUploadError(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setCameraError(
        "Your browser does not support in-browser video recording (MediaRecorder). Please use a modern Chrome, Edge, or Firefox browser.",
      );
      return;
    }

    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      streamRef.current = stream;
      setRecorderPhase("camera_ready");
    } catch (error) {
      setCameraError(describeMediaError(error));
    }
  };

  const handleStartRecording = () => {
    setCameraError(null);
    setUploadError(null);

    if (!streamRef.current) {
      setCameraError("Enable your camera and microphone before starting the recording.");
      return;
    }

    try {
      const mimeType = pickSupportedRecorderMimeType();
      const recorder = mimeType
        ? new MediaRecorder(streamRef.current, { mimeType })
        : new MediaRecorder(streamRef.current);

      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || "video/webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        chunksRef.current = [];
        stopCameraStream();

        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        setRecordedBlob(blob);
        setRecorderPhase("preview");
      };

      recorder.onerror = () => {
        setCameraError("A recording error occurred. Please re-enable your camera and try again.");
        stopCameraStream();
        setRecorderPhase("idle");
      };

      mediaRecorderRef.current = recorder;
      setElapsedSeconds(0);
      recorder.start(1000);
      setRecorderPhase("recording");
    } catch (error) {
      setCameraError(describeMediaError(error));
    }
  };

  const handleStopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    }
  };

  const handleReRecord = async () => {
    if (uploadMutation.isPending) return;
    setUploadError(null);
    setRecordedBlob(null);
    setElapsedSeconds(0);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    await handleEnableCamera();
  };

  const handleSubmitVideo = () => {
    if (!recordedBlob || uploadMutation.isPending) return;
    setUploadError(null);
    uploadMutation.mutate(recordedBlob);
  };

  if (applicationQuery.isPending) {
    return (
      <LoadingState
        title="Loading micro-interview..."
        description="Verifying your application access and interview session."
      />
    );
  }

  if (applicationQuery.isError) {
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
          title="Unable to access this micro-interview"
          description={
            applicationQuery.error instanceof ApiError
              ? applicationQuery.error.message
              : "This application was not found or does not belong to your account."
          }
          onRetry={() => void applicationQuery.refetch()}
        />
      </div>
    );
  }

  const application = applicationQuery.data;
  const job = getApplicationJob(application);
  const company = getApplicationCompany(application);
  const questionSet = questionsQuery.data ?? null;
  const session = sessionQuery.data ?? null;

  const orderedQuestions: InterviewQuestionItem[] = [
    ...(session?.questionsSnapshot ?? questionSet?.questions ?? []),
  ].sort((a, b) => a.order - b.order);

  const totalEstimatedSeconds = orderedQuestions.reduce(
    (sum, item) => sum + (item.estimatedDurationSeconds || 120),
    0,
  );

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
        href={`/candidate/applications/${applicationId}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Application Details
      </Link>

      {/* Top Context Header */}
      <Card variant="elevated" padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" dot>
                Video Micro-Interview
              </Badge>
              {session ? <InterviewStatusBadge status={session.status} /> : null}
              {session && session.status === "submitted" ? (
                <AiScreeningStatusBadge status={session.aiScreeningStatus} />
              ) : null}
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink">
              {job?.title ?? "Job Position"}
            </h1>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-secondary">
              <Building2 className="h-4 w-4 text-ink-muted" />
              <span>{company?.companyName ?? "Company"}</span>
            </p>
          </div>

          {orderedQuestions.length > 0 ? (
            <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-subtle px-4 py-2.5 text-xs">
              <div>
                <p className="text-ink-muted">Questions</p>
                <p className="font-display text-sm font-bold text-ink">
                  {orderedQuestions.length}
                </p>
              </div>
              <span className="h-7 w-px bg-line" aria-hidden="true" />
              <div>
                <p className="text-ink-muted">Est. duration</p>
                <p className="font-display text-sm font-bold text-ink">
                  {formatEstimatedMinutes(totalEstimatedSeconds)}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </Card>

      {/* Loading Questions / Session */}
      {questionsQuery.isPending || sessionQuery.isPending ? (
        <LoadingState
          title="Preparing interview session..."
          description="Checking interview questions and session status."
        />
      ) : questionsQuery.isError || sessionQuery.isError ? (
        <ErrorState
          title="Unable to load interview data"
          description={
            (questionsQuery.error instanceof ApiError && questionsQuery.error.message) ||
            (sessionQuery.error instanceof ApiError && sessionQuery.error.message) ||
            "Please try refreshing the page."
          }
          onRetry={() => {
            void questionsQuery.refetch();
            void sessionQuery.refetch();
          }}
        />
      ) : orderedQuestions.length === 0 && !session ? (
        /* Case 1: Questions not generated by company yet */
        <EmptyState
          icon={<Clock className="h-5 w-5 text-brand" />}
          title="Interview questions are not ready yet"
          description="The hiring team has not generated micro-interview questions for this application yet. You will receive a notification as soon as they are ready."
          action={
            <Link
              href={`/candidate/applications/${applicationId}`}
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              Return to Application
            </Link>
          }
        />
      ) : !session ? (
        /* Case 2: Questions ready, session not started yet */
        <div className="space-y-6">
          <Card padding="lg">
            <CardHeader>
              <CardTitle>Before You Start</CardTitle>
              <CardDescription>
                Review your tailored questions below. You will record a single continuous video
                answering all questions in order.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              {startMutation.isError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-soft px-4 py-3 text-xs font-medium text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  <span>
                    {startMutation.error instanceof ApiError
                      ? startMutation.error.message
                      : "Could not start the micro-interview session."}
                  </span>
                </div>
              ) : null}

              <ol className="space-y-3">
                {orderedQuestions.map((question) => (
                  <li
                    key={question.order}
                    className="rounded-xl border border-line bg-surface-subtle/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">
                          {question.order}
                        </span>
                        <Badge variant="brand">
                          {QUESTION_CATEGORY_LABELS[question.category]}
                        </Badge>
                        <Badge variant="neutral">
                          {QUESTION_DIFFICULTY_LABELS[question.difficulty]}
                        </Badge>
                        {question.focusSkill ? (
                          <span className="text-xs font-medium text-ink-muted">
                            Focus: {question.focusSkill}
                          </span>
                        ) : null}
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        <Clock className="h-3.5 w-3.5" />
                        {formatEstimatedMinutes(question.estimatedDurationSeconds)}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink">
                      {question.questionText}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="flex flex-col items-start justify-between gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
                <p className="text-xs text-ink-secondary">
                  You can preview and re-record your video before submitting. Maximum file size:{" "}
                  {VIDEO_MAX_SIZE_MB}MB.
                </p>
                <Button
                  size="lg"
                  disabled={isTerminalApplication || startMutation.isPending}
                  isLoading={startMutation.isPending}
                  onClick={() => startMutation.mutate()}
                  leftIcon={<Play className="h-4 w-4" />}
                >
                  {isTerminalApplication
                    ? "Interview Unavailable"
                    : startMutation.isPending
                      ? "Starting session..."
                      : "Start Micro-Interview"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : session.status === "submitted" ? (
        /* Case 4: Submitted interview — show real Backend status + video playback */
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card padding="lg">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>Submitted Interview Video</CardTitle>
                  <AiScreeningStatusBadge status={session.aiScreeningStatus} />
                </div>
                <CardDescription>
                  {session.submittedAt
                    ? `Submitted on ${formatDateTime(session.submittedAt)}`
                    : "Your video has been submitted."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <AuthenticatedVideoPlayer
                  streamUrl={getCandidateInterviewVideoStreamUrl(applicationId)}
                  fallbackApiPath={`/candidate/applications/${applicationId}/interview/video`}
                />

                {session.video ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-subtle px-4 py-2.5 text-xs text-ink-secondary">
                    <span className="truncate font-medium text-ink">
                      {session.video.originalName}
                    </span>
                    <span>{formatFileSize(session.video.sizeBytes)}</span>
                  </div>
                ) : null}

                {/* Honest Backend screening status callout */}
                <div
                  className={cn(
                    "rounded-xl border p-4 text-xs leading-relaxed",
                    session.aiScreeningStatus === "completed"
                      ? "border-accent-border bg-accent-soft/60 text-ink"
                      : session.aiScreeningStatus === "failed"
                        ? "border-red-200 bg-danger-soft text-red-800"
                        : "border-brand-border bg-brand-soft/60 text-ink",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {session.aiScreeningStatus === "completed" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    ) : session.aiScreeningStatus === "failed" ? (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    ) : (
                      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-brand" />
                    )}
                    <div>
                      <p className="font-semibold">
                        {session.aiScreeningStatus === "pending" &&
                          "Video received — queued for AI screening"}
                        {session.aiScreeningStatus === "processing" &&
                          "AI screening is currently processing your submission"}
                        {session.aiScreeningStatus === "completed" &&
                          "Interview screening completed"}
                        {session.aiScreeningStatus === "failed" &&
                          "Automated screening encountered an issue"}
                        {session.aiScreeningStatus === "not_started" &&
                          "Video submitted — awaiting screening"}
                      </p>
                      <p className="mt-1 text-ink-secondary">
                        {session.aiScreeningStatus === "pending" ||
                        session.aiScreeningStatus === "processing"
                          ? "This page automatically refreshes your real status from the Hirely server. The hiring team will review your interview once processing finishes."
                          : session.aiScreeningStatus === "completed"
                            ? "Your micro-interview has been processed and shared with the hiring team for review."
                            : session.aiScreeningStatus === "failed"
                              ? "Your recorded video is safely stored and available for the hiring team to review directly."
                              : "Your video is safely submitted."}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-5">
            <Card padding="lg">
              <CardHeader>
                <CardTitle>Interview Questions</CardTitle>
                <CardDescription>Questions included in your submitted session.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {orderedQuestions.map((question) => (
                    <li
                      key={question.order}
                      className="rounded-xl border border-line bg-surface-subtle/60 p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-soft font-mono text-[11px] font-bold text-brand">
                          {question.order}
                        </span>
                        <Badge variant="neutral">
                          {QUESTION_CATEGORY_LABELS[question.category]}
                        </Badge>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-ink">
                        {question.questionText}
                      </p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        /* Case 3: Session in_progress — Interactive Recording Studio */
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Ordered Questions Guide */}
          <div className="lg:col-span-5">
            <Card padding="lg" className="h-full">
              <CardHeader>
                <CardTitle>Answer All Questions in One Video</CardTitle>
                <CardDescription>
                  Click a question to highlight it while you speak. Address each prompt in order.
                </CardDescription>
              </CardHeader>

              <CardContent>
                <ol className="space-y-3">
                  {orderedQuestions.map((question) => {
                    const isFocused = activeQuestionOrder === question.order;
                    return (
                      <li key={question.order}>
                        <button
                          type="button"
                          onClick={() => setActiveQuestionOrder(question.order)}
                          className={cn(
                            "w-full rounded-xl border p-4 text-left transition-all cursor-pointer",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                            isFocused
                              ? "border-brand bg-brand-soft/45 shadow-xs"
                              : "border-line bg-surface-subtle/60 hover:border-line-strong",
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "flex h-6 w-6 items-center justify-center rounded-lg font-mono text-xs font-bold",
                                  isFocused
                                    ? "bg-brand text-white"
                                    : "bg-brand-soft text-brand",
                                )}
                              >
                                {question.order}
                              </span>
                              <Badge variant={isFocused ? "brand" : "neutral"}>
                                {QUESTION_CATEGORY_LABELS[question.category]}
                              </Badge>
                            </div>
                            <span className="font-mono text-[11px] text-ink-muted">
                              {formatEstimatedMinutes(question.estimatedDurationSeconds)}
                            </span>
                          </div>
                          <p className="mt-2.5 text-sm leading-relaxed text-ink">
                            {question.questionText}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </CardContent>
            </Card>
          </div>

          {/* Right: Camera / MediaRecorder / Preview / Upload */}
          <div className="lg:col-span-7">
            <Card padding="lg">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Recording Studio</CardTitle>
                    <CardDescription>
                      Record your response, review the playback, and submit when ready.
                    </CardDescription>
                  </div>
                  {recorderPhase === "recording" ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-danger-soft px-3 py-1 font-mono text-xs font-bold text-danger">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
                      REC {formatTimer(elapsedSeconds)}
                    </span>
                  ) : null}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {cameraError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-danger-soft px-4 py-3 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    <span>{cameraError}</span>
                  </div>
                ) : null}

                {uploadError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-danger-soft px-4 py-3 text-xs font-medium text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    <span>{uploadError}</span>
                  </div>
                ) : null}

                {/* Video Viewport */}
                <div className="relative overflow-hidden rounded-2xl border border-line bg-ink aspect-video">
                  {recorderPhase === "idle" ? (
                    <div className="flex h-full flex-col items-center justify-center p-6 text-center text-white">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white">
                        <Camera className="h-6 w-6" />
                      </div>
                      <p className="mt-4 font-display text-base font-semibold">
                        Enable your camera &amp; microphone
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-slate-300">
                        Your video stays in browser memory until you review it and click Submit.
                      </p>
                      <Button
                        className="mt-5"
                        onClick={() => void handleEnableCamera()}
                        leftIcon={<Video className="h-4 w-4" />}
                      >
                        Enable Camera &amp; Mic
                      </Button>
                    </div>
                  ) : recorderPhase === "preview" && previewUrl ? (
                    <video
                      controls
                      playsInline
                      src={previewUrl}
                      className="h-full w-full bg-ink object-contain"
                    />
                  ) : (
                    <video
                      ref={liveVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="h-full w-full bg-ink object-cover"
                    />
                  )}
                </div>

                {/* Upload progress bar */}
                {uploadMutation.isPending ? (
                  <div className="rounded-xl border border-brand-border bg-brand-soft/60 p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-brand" />
                        Uploading interview video...
                      </span>
                      <span className="font-mono text-brand">{uploadProgress}%</span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        style={{ width: `${Math.max(uploadProgress, 6)}%` }}
                        className="h-full rounded-full bg-brand transition-all duration-200"
                      />
                    </div>
                  </div>
                ) : null}

                {/* Recorder Controls */}
                {recorderPhase === "camera_ready" ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-subtle p-4">
                    <p className="text-xs text-ink-secondary">
                      Camera ready. Click Start Recording when you are ready to answer all{" "}
                      {orderedQuestions.length} questions.
                    </p>
                    <Button
                      onClick={handleStartRecording}
                      leftIcon={<Play className="h-4 w-4" />}
                    >
                      Start Recording
                    </Button>
                  </div>
                ) : null}

                {recorderPhase === "recording" ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-danger-soft/50 p-4">
                    <p className="text-xs font-medium text-ink">
                      Recording in progress ({formatTimer(elapsedSeconds)}). Click Stop when you
                      have finished answering all questions.
                    </p>
                    <Button
                      variant="danger"
                      onClick={handleStopRecording}
                      leftIcon={<Square className="h-3.5 w-3.5 fill-current" />}
                    >
                      Stop Recording
                    </Button>
                  </div>
                ) : null}

                {recorderPhase === "preview" && recordedBlob ? (
                  <div className="space-y-3 rounded-xl border border-line bg-surface-subtle p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-ink">
                        Preview ready · {formatTimer(elapsedSeconds)} ·{" "}
                        {formatFileSize(recordedBlob.size)}
                      </span>
                      {recordedBlob.size > VIDEO_MAX_SIZE_BYTES ? (
                        <Badge variant="danger">Exceeds {VIDEO_MAX_SIZE_MB}MB limit</Badge>
                      ) : (
                        <Badge variant="accent">Within {VIDEO_MAX_SIZE_MB}MB limit</Badge>
                      )}
                    </div>

                    <p className="text-xs text-ink-secondary">
                      Watch your recording above before submitting. Once submitted, the interview
                      video cannot be replaced.
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                      <Button
                        variant="outline"
                        disabled={uploadMutation.isPending}
                        onClick={() => void handleReRecord()}
                        leftIcon={<RotateCcw className="h-4 w-4" />}
                      >
                        Re-record
                      </Button>
                      <Button
                        disabled={
                          uploadMutation.isPending || recordedBlob.size > VIDEO_MAX_SIZE_BYTES
                        }
                        isLoading={uploadMutation.isPending}
                        onClick={handleSubmitVideo}
                        leftIcon={<UploadCloud className="h-4 w-4" />}
                      >
                        {uploadMutation.isPending
                          ? `Uploading (${uploadProgress}%)...`
                          : "Submit Interview Video"}
                      </Button>
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </motion.div>
  );
}
