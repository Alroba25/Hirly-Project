"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button, Dialog } from "@/components/ui";
import { ApiError } from "@/lib/api-error";
import { ApplicationStatusBadge } from "@/features/applications/components/application-status-badge";
import {
  APPLICATION_STATUS_LABELS,
  type ApplicationStatus,
} from "@/features/applications/types/application.types";
import { companyAnalyticsQueryKeys } from "@/features/company/services/company-analytics.service";
import {
  companyApplicationsQueryKeys,
  updateCompanyApplicationStatus,
} from "@/features/company/services/company-applications.service";
import { COMPANY_STATUS_TRANSITIONS } from "@/features/company/types/company.types";
import { notificationsQueryKeys } from "@/features/notifications/services/notifications.service";

export interface ApplicationStatusManagerProps {
  applicationId: string;
  currentStatus: ApplicationStatus;
  candidateName: string;
}

export function ApplicationStatusManager({
  applicationId,
  currentStatus,
  candidateName,
}: ApplicationStatusManagerProps) {
  const queryClient = useQueryClient();
  const [selectedTarget, setSelectedTarget] = useState<ApplicationStatus | null>(null);
  const [note, setNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const allowedTargets = COMPANY_STATUS_TRANSITIONS[currentStatus] ?? [];

  const updateMutation = useMutation({
    mutationFn: (payload: { status: ApplicationStatus; note: string }) =>
      updateCompanyApplicationStatus(applicationId, payload),
    onSuccess: (updatedApp) => {
      setErrorMessage(null);
      setSuccessMessage(
        `Status updated to "${APPLICATION_STATUS_LABELS[updatedApp.status]}".`,
      );
      setSelectedTarget(null);
      setNote("");
      queryClient.setQueryData(companyApplicationsQueryKeys.detail(applicationId), updatedApp);
      void queryClient.invalidateQueries({ queryKey: companyApplicationsQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: companyAnalyticsQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKeys.all });
    },
    onError: (error) => {
      setSuccessMessage(null);
      setErrorMessage(
        error instanceof ApiError ? error.message : "Unable to update application status.",
      );
      setSelectedTarget(null);
    },
  });

  return (
    <div className="space-y-3">
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-ink"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      {allowedTargets.length === 0 ? (
        <p className="text-xs text-ink-muted">
          This application is in a terminal state ({APPLICATION_STATUS_LABELS[currentStatus]}) and
          cannot be transitioned further.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted">Move to:</span>
          {allowedTargets.map((target) => (
            <Button
              key={target}
              variant={
                target === "rejected"
                  ? "outline"
                  : target === "hired" || target === "offered" || target === "shortlisted"
                    ? "accent"
                    : "primary"
              }
              size="sm"
              onClick={() => {
                setErrorMessage(null);
                setSuccessMessage(null);
                setSelectedTarget(target);
              }}
              className={
                target === "rejected"
                  ? "border-red-200 text-danger hover:bg-danger-soft hover:border-red-300"
                  : undefined
              }
            >
              {APPLICATION_STATUS_LABELS[target]}
            </Button>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(selectedTarget)}
        onClose={() => {
          if (!updateMutation.isPending) {
            setSelectedTarget(null);
            setNote("");
          }
        }}
        title="Confirm Status Change"
        description={`Update ${candidateName}'s application status. The candidate will be notified.`}
        footer={
          selectedTarget ? (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={updateMutation.isPending}
                onClick={() => {
                  setSelectedTarget(null);
                  setNote("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant={selectedTarget === "rejected" ? "danger" : "primary"}
                size="sm"
                isLoading={updateMutation.isPending}
                disabled={updateMutation.isPending || note.length > 500}
                onClick={() =>
                  updateMutation.mutate({ status: selectedTarget, note: note.trim() })
                }
              >
                Confirm {APPLICATION_STATUS_LABELS[selectedTarget]}
              </Button>
            </>
          ) : null
        }
      >
        {selectedTarget ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-subtle p-3">
              <ApplicationStatusBadge status={currentStatus} />
              <ArrowRight className="h-4 w-4 text-ink-muted" />
              <ApplicationStatusBadge status={selectedTarget} />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="status-change-note" className="font-medium text-ink">
                  Internal note (optional)
                </label>
                <span className="font-mono text-[11px] text-ink-muted">{note.length}/500</span>
              </div>
              <textarea
                id="status-change-note"
                rows={3}
                maxLength={500}
                value={note}
                disabled={updateMutation.isPending}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add context for your hiring team's status history..."
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand resize-y"
              />
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
