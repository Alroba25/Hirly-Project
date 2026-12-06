import type { ReactNode } from "react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { AuthVisualPanel } from "@/features/auth/components/auth-visual-panel";

export interface AuthSplitShellProps {
  children: ReactNode;
}

export function AuthSplitShell({ children }: AuthSplitShellProps) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      {/* Left form column */}
      <div className="flex min-w-0 flex-col justify-between px-5 py-6 sm:px-10 lg:px-14 xl:px-16">
        <header className="flex items-center justify-between gap-4">
          <BrandLogo href="/" />
        </header>

        <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          {children}
        </main>

        <footer className="flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted">
          <span>&copy; {new Date().getFullYear()} Hirely</span>
          <span>Secure cookie-based authentication</span>
        </footer>
      </div>

      {/* Right AI hiring visual column */}
      <AuthVisualPanel />
    </div>
  );
}
