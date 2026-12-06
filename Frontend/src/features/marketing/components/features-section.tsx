import {
  BarChart3,
  FileSearch,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/shared/motion-primitives";

const features = [
  {
    icon: Sparkles,
    badge: "Core Screening",
    title: "AI-Powered Candidate Screening",
    description:
      "Evaluate incoming applications against role-specific criteria rather than keyword matching alone. Surface strong-fit candidates quickly while maintaining consistent standards across every applicant.",
    highlights: ["Role-aligned rubrics", "Consistent first-round evaluation"],
    span: "lg:col-span-7",
    accent: "brand" as const,
  },
  {
    icon: FileSearch,
    badge: "Personalized Prompts",
    title: "CV-Based Interview Question Generation",
    description:
      "Automatically generate focused interview questions grounded in each candidate's actual projects, skills, and career history—eliminating generic, repetitive screening scripts.",
    highlights: ["Tailored to real experience", "Covers role gaps proactively"],
    span: "lg:col-span-5",
    accent: "accent" as const,
  },
  {
    icon: Video,
    badge: "Async Experience",
    title: "Video Micro-Interviews",
    description:
      "Replace scheduling bottlenecks with concise, structured asynchronous video prompts. Candidates respond when ready, and reviewers evaluate at their own pace.",
    highlights: ["Time-boxed questions", "Zero calendar back-and-forth"],
    span: "lg:col-span-4",
    accent: "brand" as const,
  },
  {
    icon: ShieldCheck,
    badge: "Transparent AI",
    title: "Evidence-Based AI Screening Results",
    description:
      "Every evaluation criterion is paired with direct transcript excerpts and reasoning—giving hiring managers auditability and trust instead of an opaque score.",
    highlights: ["Cited response evidence", "Human-in-the-loop decisions"],
    span: "lg:col-span-4",
    accent: "accent" as const,
  },
  {
    icon: BarChart3,
    badge: "Pipeline Clarity",
    title: "Data-Driven Hiring Analytics",
    description:
      "Track stage progression, screening completion, and rubric alignment across open roles to spot bottlenecks and continuously improve hiring quality.",
    highlights: ["Funnel visibility", "Structured candidate comparison"],
    span: "lg:col-span-4",
    accent: "brand" as const,
  },
];

export function FeaturesSection() {
  return (
    <section id="platform" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn className="max-w-2xl">
          <Badge variant="brand" dot>
            Platform Capabilities
          </Badge>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Built for thorough screening at modern hiring velocity
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Every part of Hirely works together to turn unstructured applications into clear,
            comparable hiring signal.
          </p>
        </FadeIn>

        <StaggerContainer className="mt-12 grid gap-5 lg:grid-cols-12">
          {features.map((feature) => {
            const Icon = feature.icon;
            const isAccent = feature.accent === "accent";

            return (
              <StaggerItem key={feature.title} className={feature.span}>
                <Card
                  variant="interactive"
                  padding="lg"
                  className="flex h-full flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div
                        className={
                          isAccent
                            ? "flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent-hover"
                            : "flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand"
                        }
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge variant={isAccent ? "accent" : "neutral"}>{feature.badge}</Badge>
                    </div>

                    <h3 className="mt-5 font-display text-xl font-semibold text-ink">
                      {feature.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                      {feature.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
                    {feature.highlights.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </div>
    </section>
  );
}
