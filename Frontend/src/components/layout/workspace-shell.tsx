"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  FileText,
  LayoutDashboard,
  LogOut,
  UserCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge, Button } from "@/components/ui";
import { useAuth } from "@/providers/auth-provider";
import { AUTH_ROUTES } from "@/features/auth/utils/auth-redirect";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import type { UserRole } from "@/types/auth";
import { cn } from "@/utils/cn";

export type WorkspaceNavIcon =
  | "dashboard"
  | "jobs"
  | "applications"
  | "notifications"
  | "profile";

const navIcons: Record<WorkspaceNavIcon, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  jobs: Briefcase,
  applications: FileText,
  notifications: Bell,
  profile: UserCheck,
};

export interface WorkspaceNavItem {
  label: string;
  href: string;
  icon?: WorkspaceNavIcon;
  exact?: boolean;
}

export interface WorkspaceShellProps {
  role: UserRole;
  title: string;
  navItems: WorkspaceNavItem[];
  notificationsHref?: string;
  children: ReactNode;
}

export function WorkspaceShell({
  role,
  title,
  navItems,
  notificationsHref,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoggingOut } = useAuth();

  const roleLabel = role === "company" ? "Company Workspace" : "Candidate Workspace";
  const homeHref = role === "company" ? AUTH_ROUTES.companyDashboard : AUTH_ROUTES.candidateJobs;
  const profileHref = role === "company" ? "/company/profile" : AUTH_ROUTES.candidateProfileSetup;
  const userInitial = user?.fullName?.trim().charAt(0).toUpperCase() || "U";

  const handleLogout = async () => {
    await logout();
    router.replace(AUTH_ROUTES.login);
  };

  const isNavItemActive = (item: WorkspaceNavItem) => {
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="sm" variant="responsive" href={homeHref} />
            <span className="hidden h-5 w-px bg-line sm:inline-block" aria-hidden="true" />
            <Badge
              variant={role === "company" ? "brand" : "accent"}
              dot
              className="hidden shrink-0 sm:inline-flex"
            >
              {roleLabel}
            </Badge>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {role === "candidate" ? (
              <Link
                href={AUTH_ROUTES.candidateJobs}
                className={cn(
                  "hidden items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-150 md:inline-flex",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                  pathname === AUTH_ROUTES.candidateJobs
                    ? "border-brand/40 bg-brand-soft text-brand"
                    : "border-line bg-surface-subtle text-ink-secondary hover:border-brand hover:bg-brand-soft hover:text-brand",
                )}
              >
                <Briefcase className="h-3.5 w-3.5" />
                <span>Browse Jobs</span>
              </Link>
            ) : (
              <Link
                href={AUTH_ROUTES.companyDashboard}
                className={cn(
                  "hidden items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-150 md:inline-flex",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                  pathname === AUTH_ROUTES.companyDashboard
                    ? "border-brand/40 bg-brand-soft text-brand"
                    : "border-line bg-surface-subtle text-ink-secondary hover:border-brand hover:bg-brand-soft hover:text-brand",
                )}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Dashboard</span>
              </Link>
            )}

            <NotificationBell viewAllHref={notificationsHref} />

            {user ? (
              <Link
                href={profileHref}
                title={`Open ${role === "company" ? "Company Profile" : "My Profile"}`}
                className={cn(
                  "group hidden max-w-[230px] items-center gap-2.5 rounded-xl border px-2.5 py-1.5 transition-all duration-150 sm:inline-flex",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                  pathname === profileHref
                    ? "border-brand/50 bg-brand-soft"
                    : "border-line bg-surface-subtle hover:border-brand hover:bg-brand-soft",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-xs font-bold transition-colors",
                    pathname === profileHref
                      ? "bg-brand text-white"
                      : "bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white",
                  )}
                >
                  {userInitial}
                </span>
                <span className="flex min-w-0 flex-col text-left leading-tight">
                  <span
                    className={cn(
                      "truncate text-xs font-semibold transition-colors",
                      pathname === profileHref
                        ? "text-brand"
                        : "text-ink group-hover:text-brand",
                    )}
                  >
                    {user.fullName}
                  </span>
                  <span className="truncate text-[11px] text-ink-muted">{user.email}</span>
                </span>
              </Link>
            ) : null}

            <Button
              variant="outline"
              size="sm"
              isLoading={isLoggingOut}
              onClick={handleLogout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Sign out
            </Button>
          </div>
        </div>

        {/* Mobile horizontal navigation bar */}
        <div className="border-t border-line bg-surface px-4 py-2 lg:hidden">
          <nav aria-label={`${title} mobile`} className="flex items-center gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const active = isNavItemActive(item);
              const Icon = item.icon ? navIcons[item.icon] : null;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                    active
                      ? "bg-brand-soft text-brand"
                      : "text-ink-secondary hover:bg-brand-soft/70 hover:text-brand",
                  )}
                >
                  {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl items-start gap-6 px-4 py-7 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="hidden min-w-0 lg:sticky lg:top-24 lg:col-span-3 lg:block">
          <nav
            aria-label={title}
            className="rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-card)]"
          >
            <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              {title}
            </p>
            <ul className="mt-1 space-y-1">
              {navItems.map((item) => {
                const active = isNavItemActive(item);
                const Icon = item.icon ? navIcons[item.icon] : null;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all duration-150",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                        active
                          ? "bg-brand-soft font-semibold text-brand"
                          : "font-medium text-ink-secondary hover:bg-brand-soft/70 hover:text-brand",
                      )}
                    >
                      {Icon ? (
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            active
                              ? "text-brand"
                              : "text-ink-muted group-hover:text-brand",
                          )}
                        />
                      ) : null}
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="min-w-0 lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
