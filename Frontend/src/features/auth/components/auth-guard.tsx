"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { HirelyFullScreenLoader, HirelyInlineLoader } from "@/components/shared/hirely-loader";
import { useAuth } from "@/providers/auth-provider";
import {
  AUTH_ROUTES,
  buildLoginRedirectUrl,
  getPostAuthRedirectPath,
  readNextParamFromWindow,
  resolveSafeReturnPath,
} from "@/features/auth/utils/auth-redirect";
import type { UserRole } from "@/types/auth";

export interface ProtectedRouteProps {
  /**
   * Optional role or list of roles permitted on this route.
   * Omit to allow any authenticated user regardless of role.
   */
  allowedRole?: UserRole | UserRole[];
  children: ReactNode;
}

function isRoleAllowed(role: UserRole | null, allowedRole?: UserRole | UserRole[]): boolean {
  if (!allowedRole) return true;
  if (!role) return false;
  return Array.isArray(allowedRole) ? allowedRole.includes(role) : role === allowedRole;
}

export function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, session, role, profileCompleted } = useAuth();

  const rolePermitted = isRoleAllowed(role, allowedRole);
  const needsCandidateProfileSetup =
    role === "candidate" &&
    allowedRole === "candidate" &&
    profileCompleted === false &&
    pathname !== AUTH_ROUTES.candidateProfileSetup;

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated" || !session) {
      const search = typeof window !== "undefined" ? window.location.search : "";
      router.replace(buildLoginRedirectUrl(`${pathname}${search}`));
      return;
    }

    if (!rolePermitted) {
      router.replace(getPostAuthRedirectPath(session));
      return;
    }

    if (needsCandidateProfileSetup) {
      router.replace(AUTH_ROUTES.candidateProfileSetup);
    }
  }, [status, session, rolePermitted, needsCandidateProfileSetup, pathname, router]);

  if (status === "loading") {
    return <HirelyFullScreenLoader />;
  }

  if (status !== "authenticated" || !session || !rolePermitted) {
    return <HirelyFullScreenLoader />;
  }

  if (needsCandidateProfileSetup) {
    return <HirelyFullScreenLoader />;
  }

  return <>{children}</>;
}

export function AuthenticatedRoute({ children }: { children: ReactNode }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, session } = useAuth();

  useEffect(() => {
    if (status === "authenticated" && session) {
      router.replace(resolveSafeReturnPath(readNextParamFromWindow(), session));
    }
  }, [status, session, router]);

  if (status === "loading" || (status === "authenticated" && session)) {
    return (
      <div className="flex min-h-[260px] items-center justify-center">
        <HirelyInlineLoader size="md" />
      </div>
    );
  }

  return <>{children}</>;
}
