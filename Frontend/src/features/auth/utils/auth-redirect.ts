import type { AuthMeData } from "@/types/auth";

export const AUTH_ROUTES = {
  login: "/login",
  register: "/register",
  companyDashboard: "/company",
  candidateWorkspace: "/candidate",
  candidateJobs: "/candidate/jobs",
  candidateProfileSetup: "/candidate/profile-setup",
} as const;

export function isProtectedWorkspacePath(pathname: string): boolean {
  return (
    pathname === AUTH_ROUTES.candidateWorkspace ||
    pathname.startsWith(`${AUTH_ROUTES.candidateWorkspace}/`) ||
    pathname === AUTH_ROUTES.companyDashboard ||
    pathname.startsWith(`${AUTH_ROUTES.companyDashboard}/`)
  );
}

export function isAuthRoutePath(pathname: string): boolean {
  return pathname === AUTH_ROUTES.login || pathname === AUTH_ROUTES.register;
}

function isSafeInternalPath(path?: string | null): path is string {
  if (!path) return false;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  const pathnameOnly = path.split("?")[0];
  if (isAuthRoutePath(pathnameOnly)) return false;
  return true;
}

export function buildLoginRedirectUrl(returnTo?: string | null): string {
  if (!isSafeInternalPath(returnTo)) {
    return AUTH_ROUTES.login;
  }
  return `${AUTH_ROUTES.login}?next=${encodeURIComponent(returnTo)}`;
}

export function getPostAuthRedirectPath(session: AuthMeData): string {
  if (session.user.role === "company") {
    return AUTH_ROUTES.companyDashboard;
  }

  if (session.profileCompleted === false) {
    return AUTH_ROUTES.candidateProfileSetup;
  }

  return AUTH_ROUTES.candidateJobs;
}

/**
 * Resolves a safe post-login redirect target honoring both open-redirect protection
 * and role / candidate profile-completion rules.
 */
export function resolveSafeReturnPath(
  rawNext: string | null | undefined,
  session: AuthMeData,
): string {
  const defaultTarget = getPostAuthRedirectPath(session);

  if (!isSafeInternalPath(rawNext)) {
    return defaultTarget;
  }

  const pathnameOnly = rawNext.split("?")[0];

  if (session.user.role === "candidate") {
    if (session.profileCompleted === false) {
      return AUTH_ROUTES.candidateProfileSetup;
    }
    if (
      pathnameOnly === AUTH_ROUTES.candidateWorkspace ||
      pathnameOnly.startsWith(`${AUTH_ROUTES.candidateWorkspace}/`)
    ) {
      return rawNext;
    }
    return defaultTarget;
  }

  if (
    pathnameOnly === AUTH_ROUTES.companyDashboard ||
    pathnameOnly.startsWith(`${AUTH_ROUTES.companyDashboard}/`)
  ) {
    return rawNext;
  }

  return defaultTarget;
}

export function readNextParamFromWindow(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("next");
}
