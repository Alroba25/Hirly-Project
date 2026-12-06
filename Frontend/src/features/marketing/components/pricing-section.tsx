import Link from "next/link";
import { Check } from "lucide-react";
import { Badge, Card, buttonClasses } from "@/components/ui";
import { FadeIn, StaggerContainer, StaggerItem } from "@/components/shared/motion-primitives";

const plans = [
  {
    name: "Starter",
    badge: "Small Teams",
    subtitle: "For growing teams standardizing their first structured hiring pipeline.",
    featured: false,
    ctaLabel: "Get Started",
    ctaHref: "/register",
    items: [
      "Structured job postings & custom rubrics",
      "CV-based interview question generation",
      "Asynchronous video micro-interviews",
      "Evidence-based AI screening summaries",
    ],
  },
  {
    name: "Growth",
    badge: "Most Flexible",
    subtitle: "For multi-role hiring teams collaborating across engineering, product, and ops.",
    featured: true,
    ctaLabel: "Start Growth Workspace",
    ctaHref: "/register",
    items: [
      "Everything in Starter",
      "Multi-reviewer scoring & shared notes",
      "Data-driven hiring funnel analytics",
      "Role-based company workspace permissions",
    ],
  },
  {
    name: "Enterprise",
    badge: "Custom Scale",
    subtitle: "For organizations needing tailored workflows, security reviews, and onboarding.",
    featured: false,
    ctaLabel: "Contact Team",
    ctaHref: "/register",
    items: [
      "Everything in Growth",
      "Custom evaluation rubric templates",
      "Dedicated onboarding & workflow guidance",
      "Flexible API & deployment alignment",
    ],
  },
];

export function PricingSection() {
  return (
    <section id="pricing" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn className="mx-auto max-w-2xl text-center">
          <Badge variant="brand" dot>
            Plans & Workspaces
          </Badge>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Structured hiring that scales with your team
          </h2>
          <p className="mt-3 text-base text-ink-secondary">
            Choose the workspace tier that fits your current hiring cadence, with clear capabilities
            at every stage.
          </p>
        </FadeIn>

        <StaggerContainer className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <StaggerItem key={plan.name}>
              <Card
                variant={plan.featured ? "elevated" : "default"}
                padding="lg"
                className={
                  plan.featured
                    ? "relative flex h-full flex-col justify-between border-brand/40 ring-1 ring-brand/15"
                    : "flex h-full flex-col justify-between"
                }
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-bold text-ink">{plan.name}</h3>
                    <Badge variant={plan.featured ? "brand" : "neutral"}>{plan.badge}</Badge>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                    {plan.subtitle}
                  </p>

                  <ul className="mt-6 space-y-3 border-t border-line pt-6">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-ink">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-hover">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    href={plan.ctaHref}
                    className={buttonClasses({
                      variant: plan.featured ? "primary" : "outline",
                      fullWidth: true,
                    })}
                  >
                    {plan.ctaLabel}
                  </Link>
                </div>
              </Card>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
