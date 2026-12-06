"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HirelyFullScreenLoader } from "@/components/shared/hirely-loader";
import { useAuth } from "@/providers/auth-provider";
import { AuthSplitShell } from "@/features/auth/components/auth-split-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { getPostAuthRedirectPath } from "@/features/auth/utils/auth-redirect";

/**
 * Root entry point (/):
 * - Restores session via AuthProvider (GET /me) without flashing any landing page.
 * - Authenticated candidates -> /candidate/jobs (or /candidate/profile-setup if incomplete).
 * - Authenticated companies -> /company.
 * - Unauthenticated visitors -> Hirely Login screen (with link to Register).
 */
export function RootEntryGate() {
  const router = useRouter();
  const { status, session } = useAuth();

  useEffect(() => {
    if (status === "authenticated" && session) {
      router.replace(getPostAuthRedirectPath(session));
    }
  }, [status, session, router]);

  if (status === "loading" || (status === "authenticated" && session)) {
    return <HirelyFullScreenLoader />;
  }

  return (
    <AuthSplitShell>
      <LoginForm />
    </AuthSplitShell>
  );
}
