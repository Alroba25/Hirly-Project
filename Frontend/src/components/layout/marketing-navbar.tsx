"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, LogOut, Menu, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button, Dialog, Input, buttonClasses } from "@/components/ui";
import { useAuth } from "@/providers/auth-provider";
import { getPostAuthRedirectPath } from "@/features/auth/utils/auth-redirect";
import { cn } from "@/utils/cn";

const navLinks = [
  { label: "Platform", href: "/#platform" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
];

const demoRequestSchema = z.object({
  fullName: z.string().min(2, "Please enter your full name."),
  workEmail: z.string().email("Please enter a valid work email."),
  company: z.string().min(2, "Please enter your company name."),
});

type DemoRequestValues = z.infer<typeof demoRequestSchema>;

export function MarketingNavbar() {
  const { isAuthenticated, session, logout, isLoggingOut } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const workspaceHref = session ? getPostAuthRedirectPath(session) : "/login";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DemoRequestValues>({
    resolver: zodResolver(demoRequestSchema),
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleCloseDemo = () => {
    setDemoOpen(false);
    setSubmittedEmail(null);
    reset();
  };

  const onSubmitDemo = (values: DemoRequestValues) => {
    setSubmittedEmail(values.workEmail);
  };

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-all duration-200",
          scrolled
            ? "hirely-glass border-b border-line/80 shadow-[0_4px_20px_rgba(23,32,51,0.04)]"
            : "border-b border-transparent bg-transparent",
        )}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-ink/[0.04] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  isLoading={isLoggingOut}
                  onClick={() => void logout()}
                  leftIcon={<LogOut className="h-3.5 w-3.5" />}
                >
                  Sign out
                </Button>
                <Link
                  href={workspaceHref}
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <span>Go to Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={buttonClasses({ variant: "ghost", size: "sm" })}
                >
                  Login
                </Link>
                <Button
                  size="sm"
                  onClick={() => setDemoOpen(true)}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Book a Demo
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden border-t border-line bg-surface md:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-xl px-3.5 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
                  {isAuthenticated ? (
                    <>
                      <Link
                        href={workspaceHref}
                        onClick={() => setMobileOpen(false)}
                        className={buttonClasses({ variant: "primary", size: "md", fullWidth: true })}
                      >
                        <span>Go to Workspace</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Button
                        variant="outline"
                        fullWidth
                        isLoading={isLoggingOut}
                        onClick={() => {
                          setMobileOpen(false);
                          void logout();
                        }}
                        leftIcon={<LogOut className="h-4 w-4" />}
                      >
                        Sign out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className={buttonClasses({ variant: "outline", size: "md", fullWidth: true })}
                      >
                        Login
                      </Link>
                      <Button
                        fullWidth
                        onClick={() => {
                          setMobileOpen(false);
                          setDemoOpen(true);
                        }}
                        rightIcon={<ArrowRight className="h-4 w-4" />}
                      >
                        Book a Demo
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <Dialog
        open={demoOpen}
        onClose={handleCloseDemo}
        title={submittedEmail ? "Demo inquiry captured" : "Book a Hirely walkthrough"}
        description={
          submittedEmail
            ? "Your request details are validated and ready for backend integration."
            : "See how Hirely streamlines CV-based screening, micro-interviews, and hiring analytics."
        }
      >
        {submittedEmail ? (
          <div className="rounded-xl border border-accent-border bg-accent-soft/70 p-4 text-sm text-ink">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div>
                <p className="font-semibold text-ink">Details validated for {submittedEmail}</p>
                <p className="mt-1 text-ink-secondary">
                  This form is wired with React Hook Form and Zod validation and will connect to
                  the Hirely Backend once inquiry endpoints are integrated.
                </p>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button size="sm" onClick={handleCloseDemo}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmitDemo)} className="space-y-4" noValidate>
            <Input
              label="Full name"
              placeholder="Alex Rivera"
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <Input
              label="Work email"
              type="email"
              placeholder="alex@company.com"
              error={errors.workEmail?.message}
              {...register("workEmail")}
            />
            <Input
              label="Company"
              placeholder="Northstar Labs"
              error={errors.company?.message}
              {...register("company")}
            />
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" onClick={handleCloseDemo}>
                Cancel
              </Button>
              <Button type="submit" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Request walkthrough
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
