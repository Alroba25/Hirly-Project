"use client";

import Link from "next/link";
import { ArrowRight, Home, RefreshCw } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui";
import { useAuth } from "@/providers/auth-provider";
import { getPostAuthRedirectPath } from "@/features/auth/utils/auth-redirect";

export interface ErrorPageActionsProps {
  onRetry?: () => void;
}

export function ErrorPageActions({ onRetry }: ErrorPageActionsProps) {
  const { isAuthenticated, session } = useAuth();
  const dashboardHref = isAuthenticated && session ? getPostAuthRedirectPath(session) : null;
  const dashboardLabel =
    session?.user.role === "company" ? "Company Dashboard" : "Candidate Workspace";

  return (
    <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
      {onRetry ? (
        <Button onClick={onRetry} leftIcon={<RefreshCw className="h-4 w-4" />}>
          Try Again
        </Button>
      ) : null}

      {dashboardHref ? (
        <Link
          href={dashboardHref}
          className={buttonClasses({
            variant: onRetry ? "outline" : "primary",
            size: "md",
          })}
        >
          <span>{dashboardLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}

      <Link
        href="/"
        className={buttonClasses({
          variant: !onRetry && !dashboardHref ? "primary" : "outline",
          size: "md",
        })}
      >
        <Home className="h-4 w-4" />
        <span>Back to Home</span>
      </Link>
    </div>
  );
}
