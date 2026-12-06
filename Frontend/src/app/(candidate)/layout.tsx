import type { ReactNode } from "react";
import { WorkspaceShell, type WorkspaceNavItem } from "@/components/layout/workspace-shell";
import { ProtectedRoute } from "@/features/auth/components/auth-guard";

const candidateNav: WorkspaceNavItem[] = [
  { label: "Dashboard", href: "/candidate", icon: "dashboard", exact: true },
  { label: "Browse Jobs", href: "/candidate/jobs", icon: "jobs" },
  { label: "Applications", href: "/candidate/applications", icon: "applications" },
  { label: "Notifications", href: "/candidate/notifications", icon: "notifications" },
  { label: "Profile & CV", href: "/candidate/profile-setup", icon: "profile" },
];

export default function CandidateLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute allowedRole="candidate">
      <WorkspaceShell
        role="candidate"
        title="Candidate Portal"
        navItems={candidateNav}
        notificationsHref="/candidate/notifications"
      >
        {children}
      </WorkspaceShell>
    </ProtectedRoute>
  );
}
