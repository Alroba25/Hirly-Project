import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Badge, buttonClasses } from "@/components/ui";
import { FadeIn } from "@/components/shared/motion-primitives";
import { ProductPreview } from "@/features/marketing/components/product-preview";

const capabilityPills = [
  "CV-aware question generation",
  "Asynchronous video micro-interviews",
  "Evidence-cited AI screening",
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pb-20 pt-14 sm:pb-28 sm:pt-20">
      {/* Subtle architectural background */}
      <div
        aria-hidden="true"
        className="hirely-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[620px] [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-brand/[0.08] blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn className="mx-auto max-w-3xl text-center">
          <Badge variant="brand" dot className="px-3.5 py-1 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Structured Hiring Platform
          </Badge>

          <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[3.75rem]">
            Screen candidates with{" "}
            <span className="bg-gradient-to-r from-brand to-blue-500 bg-clip-text text-transparent">
              clear evidence
            </span>
            , not resume guesswork.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            Hirely transforms every candidate&apos;s CV into tailored video micro-interviews and
            transparent, rubric-aligned AI evaluations—so hiring teams identify the right people
            with confidence and speed.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className={buttonClasses({ variant: "primary", size: "lg" })}
            >
              <span>Start with Hirely</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#how-it-works"
              className={buttonClasses({ variant: "outline", size: "lg" })}
            >
              See How It Works
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-medium text-ink-secondary sm:text-sm">
            {capabilityPills.map((item) => (
              <li key={item} className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-accent" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </FadeIn>

        <FadeIn delay={0.12}>
          <ProductPreview />
        </FadeIn>
      </div>
    </section>
  );
}
