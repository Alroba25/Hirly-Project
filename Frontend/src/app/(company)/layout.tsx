import type { ReactNode } from "react";
import { WorkspaceShell, type WorkspaceNavItem } from "@/components/layout/workspace-shell";
import { ProtectedRoute } from "@/features/auth/components/auth-guard";

const companyNav: WorkspaceNavItem[] = [
  { label: "Dashboard", href: "/company", icon: "dashboard", exact: true },
  { label: "Jobs", href: "/company/jobs", icon: "jobs" },
  { label: "Applicants", href: "/company/applications", icon: "applications" },
  { label: "Notifications", href: "/company/notifications", icon: "notifications" },
  { label: "Company Profile", href: "/company/profile", icon: "profile" },
];

export default function CompanyLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRole="company">
      <WorkspaceShell
        role="company"
        title="Company Console"
        navItems={companyNav}
        notificationsHref="/company/notifications"
      >
        {children}
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
