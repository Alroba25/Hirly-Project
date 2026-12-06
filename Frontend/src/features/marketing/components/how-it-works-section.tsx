import { ClipboardList, FileSearch, PlayCircle, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/shared/motion-primitives";

const workflowSteps = [
  {
    step: "01",
    icon: ClipboardList,
    title: "Publish role & rubric",
    description:
      "Define the role description, key competencies, and what strong answers look like so every candidate is evaluated fairly.",
  },
  {
    step: "02",
    icon: FileSearch,
    title: "CV-aware prompt generation",
    description:
      "When a candidate applies, Hirely analyzes their CV alongside your rubric and prepares targeted micro-interview questions.",
  },
  {
    step: "03",
    icon: PlayCircle,
    title: "Async video micro-interview",
    description:
      "Candidates complete short, guided video responses on their own schedule—giving teams real signal without scheduling delays.",
  },
  {
    step: "04",
    icon: TrendingUp,
    title: "Evidence review & analytics",
    description:
      "Review structured AI summaries, inspect cited transcript moments, and move top candidates forward with team-wide clarity.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-y border-line bg-surface py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <Badge variant="accent" dot>
            How Hirely Works
          </Badge>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            From application to confident shortlist in four structured steps
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            A calm, transparent workflow designed for both hiring teams and candidates.
          </p>
        </FadeIn>

        <div className="relative mt-14">
          {/* Desktop connector line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-12 right-12 top-9 hidden h-px bg-gradient-to-r from-brand/25 via-brand/45 to-accent/45 lg:block"
          />

          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {workflowSteps.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.step}>
                  <div className="relative flex h-full flex-col rounded-2xl border border-line bg-surface-subtle/60 p-6 transition-colors hover:border-brand/30 hover:bg-surface">
                    <div className="flex items-center justify-between">
                      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-brand shadow-xs">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-ink-muted">
                        STEP {item.step}
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-lg font-semibold text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {item.description}
                    </p>
                  </div>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </div>
    </section>
  );
}
