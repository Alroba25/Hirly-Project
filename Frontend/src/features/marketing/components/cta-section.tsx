import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { FadeIn } from "@/components/shared/motion-primitives";

export function CtaSection() {
  return (
    <section className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center text-white shadow-[var(--shadow-elevated)] sm:px-12 sm:py-18">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl"
            />

            <div className="relative mx-auto max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Bring clarity and fairness to every hiring decision
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-300">
                Set up your Hirely workspace for structured CV screening, asynchronous video
                micro-interviews, and evidence-backed candidate reviews.
              </p>

              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className={buttonClasses({
                    variant: "primary",
                    size: "lg",
                  })}
                >
                  <span>Create Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className={buttonClasses({
                    variant: "ghost",
                    size: "lg",
                    className: "border border-white/15 text-white hover:bg-white/10 hover:text-white",
                  })}
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
