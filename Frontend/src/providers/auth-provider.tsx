"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { registerUnauthorizedHandler } from "@/lib/api-client";
import { ApiError, isUnauthorizedError } from "@/lib/api-error";
import {
  authQueryKeys,
  fetchCurrentSession,
  loginAccount,
  logoutAccount,
  registerAccount,
} from "@/features/auth/services/auth.service";
import {
  buildLoginRedirectUrl,
  isAuthRoutePath,
  isProtectedWorkspacePath,
} from "@/features/auth/utils/auth-redirect";
import type {
  AuthMeData,
  AuthStatus,
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UserRole,
} from "@/types/auth";

export interface AuthContextValue {
  session: AuthMeData | null;
  user: AuthUser | null;
  role: UserRole | null;
  profileCompleted: boolean | undefined;
  status: AuthStatus;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoggingOut: boolean;
  login: (payload: LoginPayload) => Promise<AuthMeData>;
  register: (payload: RegisterPayload) => Promise<AuthMeData>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<AuthMeData | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function safeFetchSession(): Promise<AuthMeData | null> {
  try {
    return await fetchCurrentSession();
  } catch (error) {
    if (isUnauthorizedError(error) || (error instanceof ApiError && error.status === 403)) {
      return null;
    }
    // Avoid blocking public pages when the backend is temporarily unreachable;
    // treat startup session restore as unauthenticated.
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const pathnameRef = useRef(pathname);
  const isHandlingUnauthorizedRef = useRef(false);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (isAuthRoutePath(pathname)) {
      isHandlingUnauthorizedRef.current = false;
    }
  }, [pathname]);

  const clearClientAuthState = useCallback(() => {
    queryClient.setQueryData(authQueryKeys.me(), null);
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] !== authQueryKeys.all[0],
    });
  }, [queryClient]);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      // Single-flight guard prevents duplicate cache resets or redirects when multiple
      // concurrent requests return 401 simultaneously.
      if (isHandlingUnauthorizedRef.current) {
        return;
      }

      isHandlingUnauthorizedRef.current = true;
      clearClientAuthState();

      const currentPath = pathnameRef.current || "/";

      // Avoid redirect loops if already on /login or /register, and avoid forcing
      // redirects away from public marketing pages.
      if (isAuthRoutePath(currentPath) || !isProtectedWorkspacePath(currentPath)) {
        isHandlingUnauthorizedRef.current = false;
        return;
      }

      const search = typeof window !== "undefined" ? window.location.search : "";
      router.replace(buildLoginRedirectUrl(`${currentPath}${search}`));
    });
  }, [clearClientAuthState, router]);

  const meQuery = useQuery<AuthMeData | null>({
    queryKey: authQueryKeys.me(),
    queryFn: safeFetchSession,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const hydrateSessionFromMe = useCallback(async (): Promise<AuthMeData> => {
    isHandlingUnauthorizedRef.current = false;
    const freshSession = await queryClient.fetchQuery({
      queryKey: authQueryKeys.me(),
      queryFn: fetchCurrentSession,
      staleTime: 0,
    });
    queryClient.setQueryData(authQueryKeys.me(), freshSession);
    return freshSession;
  }, [queryClient]);

  const loginMutation = useMutation({
    mutationFn: async (payload: LoginPayload): Promise<AuthMeData> => {
      await loginAccount(payload);
      return hydrateSessionFromMe();
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (payload: RegisterPayload): Promise<AuthMeData> => {
      await registerAccount(payload);
      return hydrateSessionFromMe();
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async (): Promise<void> => {
      try {
        await logoutAccount();
      } finally {
        isHandlingUnauthorizedRef.current = false;
        clearClientAuthState();
      }
    },
  });

  const refreshSession = useCallback(async (): Promise<AuthMeData | null> => {
    const result = await meQuery.refetch();
    return result.data ?? null;
  }, [meQuery]);

  const session = meQuery.data ?? null;
  const status: AuthStatus = meQuery.isPending
    ? "loading"
    : session
      ? "authenticated"
      : "unauthenticated";

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      role: session?.user.role ?? null,
      profileCompleted: session?.profileCompleted,
      status,
      isAuthenticated: status === "authenticated",
      isLoading: status === "loading",
      isLoggingOut: logoutMutation.isPending,
      login: (payload) => loginMutation.mutateAsync(payload),
      register: (payload) => registerMutation.mutateAsync(payload),
      logout: () => logoutMutation.mutateAsync(),
      refreshSession,
    }),
    [
      session,
      status,
      logoutMutation,
      loginMutation,
      registerMutation,
      refreshSession,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
