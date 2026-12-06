"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui";
import { apiClient } from "@/lib/api-client";
import { ApiError } from "@/lib/api-error";
import { cn } from "@/utils/cn";

export interface AuthenticatedVideoPlayerProps {
  /** Direct streaming URL supporting HTTP Byte-Range (206) requests with cookies. */
  streamUrl: string;
  /** Relative Backend API path used only if direct streaming fails and fallback Blob loading is requested. */
  fallbackApiPath: string;
  className?: string;
}

/**
 * Uses direct CORS-authenticated <video crossOrigin="use-credentials"> streaming by default
 * to preserve HTTP Range requests (206 Partial Content) for large videos (up to 50MB).
 * If direct playback errors, offers an authenticated Axios Blob fallback with proper ObjectURL cleanup.
 */
export function AuthenticatedVideoPlayer({
  streamUrl,
  fallbackApiPath,
  className,
}: AuthenticatedVideoPlayerProps) {
  const [streamError, setStreamError] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [isLoadingFallback, setIsLoadingFallback] = useState(false);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (fallbackUrl) {
        URL.revokeObjectURL(fallbackUrl);
      }
    };
  }, [fallbackUrl]);

  const handleLoadFallback = async () => {
    if (isLoadingFallback) return;
    setIsLoadingFallback(true);
    setFallbackError(null);

    try {
      const response = await apiClient.get<Blob>(fallbackApiPath, {
        responseType: "blob",
        timeout: 120_000,
      });
      const url = URL.createObjectURL(response.data);
      setFallbackUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setStreamError(false);
    } catch (error) {
      setFallbackError(
        error instanceof ApiError
          ? error.message
          : "Unable to load the interview video. Please try again.",
      );
    } finally {
      setIsLoadingFallback(false);
    }
  };

  if (streamError && !fallbackUrl) {
    return (
      <div
        className={cn(
          "flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-line bg-surface-subtle p-6 text-center",
          className,
        )}
      >
        <AlertCircle className="h-6 w-6 text-amber-600" />
        <p className="mt-3 text-sm font-semibold text-ink">
          Direct video streaming could not start
        </p>
        <p className="mt-1 max-w-sm text-xs text-ink-secondary">
          {fallbackError ??
            "Your browser blocked or interrupted the direct media stream. You can load the video through an authenticated request instead."}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <Button
            size="sm"
            isLoading={isLoadingFallback}
            disabled={isLoadingFallback}
            onClick={() => void handleLoadFallback()}
            leftIcon={
              isLoadingFallback ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )
            }
          >
            {isLoadingFallback ? "Loading video..." : "Load Video Safely"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-line bg-ink", className)}>
      <video
        key={fallbackUrl ?? streamUrl}
        controls
        playsInline
        preload="metadata"
        crossOrigin={fallbackUrl ? undefined : "use-credentials"}
        src={fallbackUrl ?? streamUrl}
        onError={() => {
          if (!fallbackUrl) {
            setStreamError(true);
          }
        }}
        className="aspect-video w-full bg-ink"
      />
    </div>
  );
}
