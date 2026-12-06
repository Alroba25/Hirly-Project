import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";

const footerGroups = [
  {
    title: "Platform",
    links: [
      { label: "AI Screening", href: "/#platform" },
      { label: "Video Micro-Interviews", href: "/#platform" },
      { label: "How It Works", href: "/#how-it-works" },
      { label: "Pricing", href: "/#pricing" },
    ],
  },
  {
    title: "Workspaces",
    links: [
      { label: "Company Workspace", href: "/company" },
      { label: "Candidate Portal", href: "/candidate" },
      { label: "Sign In", href: "/login" },
      { label: "Create Account", href: "/register" },
    ],
  },
  {
    title: "Standards",
    links: [
      { label: "Evidence-Based Rubrics", href: "/#platform" },
      { label: "Structured Evaluation", href: "/#how-it-works" },
      { label: "Candidate Experience", href: "/#how-it-works" },
    ],
  },
];

export function MarketingFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <BrandLogo showTagline />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-secondary">
              Hirely brings CV-aware interview generation, asynchronous video micro-interviews, and
              transparent, evidence-based AI screening into one focused hiring platform.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h3 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-ink">
                  {group.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-ink-secondary transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 rounded"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Hirely. All rights reserved.</p>
          <p>Structured, evidence-first hiring workflows for modern teams and candidates.</p>
        </div>
      </div>
    </footer>
  );
}
