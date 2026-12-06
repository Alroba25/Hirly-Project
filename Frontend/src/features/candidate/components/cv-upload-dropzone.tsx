"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Badge, Button } from "@/components/ui";
import {
  CV_ALLOWED_EXTENSIONS,
  CV_MAX_SIZE_MB,
  type CandidateCv,
} from "@/features/candidate/types/candidate-profile.types";
import { formatFileSize, validateCvFile } from "@/features/candidate/schemas/candidate-profile.schema";
import { cn } from "@/utils/cn";

export interface CvUploadDropzoneProps {
  existingCv: CandidateCv | null;
  pendingFile: File | null;
  isUploading: boolean;
  uploadProgress: number;
  isDownloading: boolean;
  error?: string | null;
  disabled?: boolean;
  hasExistingProfile: boolean;
  onFileSelected: (file: File) => void;
  onClearPendingFile: () => void;
  onDownloadExistingCv: () => void;
  onValidationError: (message: string | null) => void;
}

function formatUploadDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function CvUploadDropzone({
  existingCv,
  pendingFile,
  isUploading,
  uploadProgress,
  isDownloading,
  error,
  disabled = false,
  hasExistingProfile,
  onFileSelected,
  onClearPendingFile,
  onDownloadExistingCv,
  onValidationError,
}: CvUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleCandidateFile = (file: File | undefined) => {
    if (!file || disabled || isUploading) return;

    const validationMessage = validateCvFile(file);
    if (validationMessage) {
      onValidationError(validationMessage);
      return;
    }

    onValidationError(null);
    onFileSelected(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    handleCandidateFile(file);
    event.target.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    handleCandidateFile(file);
  };

  const openFilePicker = () => {
    if (disabled || isUploading) return;
    inputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept={CV_ALLOWED_EXTENSIONS.join(",")}
        onChange={handleInputChange}
        className="sr-only"
        aria-label="Upload CV file"
        disabled={disabled || isUploading}
      />

      {/* Active upload progress state */}
      {isUploading ? (
        <div className="rounded-2xl border border-brand-border bg-brand-soft/50 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  Uploading {pendingFile?.name ?? "CV"}...
                </p>
                <p className="text-xs text-ink-secondary">
                  Verifying file signature and attaching to your profile
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-brand">
              {uploadProgress}%
            </span>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface">
            <div
              style={{ width: `${Math.max(uploadProgress, 8)}%` }}
              className="h-full rounded-full bg-brand transition-all duration-200"
            />
          </div>
        </div>
      ) : pendingFile ? (
        /* Queued CV file for brand-new profile */
        <div className="rounded-2xl border border-brand-border bg-brand-soft/40 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-brand shadow-xs">
                <FileText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-ink">{pendingFile.name}</p>
                  <Badge variant="brand">Ready to upload</Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {formatFileSize(pendingFile.size)} · Will upload automatically when you save your
                  profile
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={openFilePicker}
                disabled={disabled}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Change
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearPendingFile}
                disabled={disabled}
                aria-label="Remove selected CV"
                leftIcon={<Trash2 className="h-3.5 w-3.5 text-danger" />}
                className="text-danger hover:bg-danger-soft hover:text-danger"
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      ) : existingCv ? (
        /* Uploaded CV stored on Backend */
        <div className="rounded-2xl border border-accent-border bg-accent-soft/45 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-accent-hover shadow-xs">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-ink">
                    {existingCv.originalName}
                  </p>
                  <Badge variant="accent">Uploaded</Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  {formatFileSize(existingCv.sizeBytes)}
                  {existingCv.uploadedAt ? ` · Uploaded ${formatUploadDate(existingCv.uploadedAt)}` : ""}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={onDownloadExistingCv}
                isLoading={isDownloading}
                disabled={disabled || isDownloading}
                leftIcon={<Download className="h-3.5 w-3.5" />}
              >
                Download
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={openFilePicker}
                disabled={disabled}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Replace CV
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* Drag-and-drop empty dropzone */
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={openFilePicker}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openFilePicker();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          aria-label="Upload CV by dragging a file or clicking to browse"
          className={cn(
            "group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-all duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2",
            isDragging
              ? "border-brand bg-brand-soft/60"
              : error
                ? "border-danger/60 bg-danger-soft/30 hover:border-danger"
                : "border-line-strong bg-surface-subtle/70 hover:border-brand/50 hover:bg-brand-soft/25",
            disabled && "pointer-events-none opacity-60",
          )}
        >
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors",
              isDragging
                ? "border-brand bg-brand text-white"
                : "border-line bg-surface text-brand group-hover:border-brand/30 group-hover:bg-brand-soft",
            )}
          >
            <UploadCloud className="h-5 w-5" />
          </div>

          <p className="mt-4 font-display text-sm font-semibold text-ink">
            {isDragging ? "Drop your CV here" : "Drag and drop your CV, or click to browse"}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Accepted formats: <span className="font-semibold text-ink">PDF, DOC, DOCX</span> · Max
            size <span className="font-semibold text-ink">{CV_MAX_SIZE_MB}MB</span>
          </p>
          {!hasExistingProfile ? (
            <p className="mt-2 text-[11px] text-ink-muted">
              Your CV will be attached automatically as soon as you save your profile details.
            </p>
          ) : null}
        </div>
      )}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
          <span>{error}</span>
        </div>
      ) : null}
    </div>
  );
}
