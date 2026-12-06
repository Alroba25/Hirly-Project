import { FileQuestion } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Badge, Card } from "@/components/ui";
import { ErrorPageActions } from "@/components/shared/error-page-actions";

export default function NotFoundPage() {
  return (
    <div className="hirely-grid-bg flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="mb-8">
        <BrandLogo />
      </div>

      <Card variant="elevated" padding="lg" className="w-full max-w-lg text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <FileQuestion className="h-7 w-7" />
        </div>

        <div className="mt-5 flex justify-center">
          <Badge variant="brand" dot>
            404 · Page Not Found
          </Badge>
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          We couldn&apos;t find that page
        </h1>

        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
          The page you are looking for may have been moved, removed, or the link might be
          incorrect.
        </p>

        <ErrorPageActions />
      </Card>
    </div>
  );
}
