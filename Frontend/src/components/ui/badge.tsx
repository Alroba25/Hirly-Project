import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

export type BadgeVariant = "brand" | "accent" | "neutral" | "warning" | "danger";

const badgeVariants: Record<BadgeVariant, string> = {
  brand: "bg-brand-soft text-brand border-brand-border/70",
  accent: "bg-accent-soft text-accent-hover border-accent-border/80",
  neutral: "bg-surface-subtle text-ink-secondary border-line",
  warning: "bg-warning-soft text-amber-800 border-amber-200",
  danger: "bg-danger-soft text-red-700 border-red-200",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

export function Badge({
  variant = "neutral",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight",
        badgeVariants[variant],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            variant === "brand" && "bg-brand",
            variant === "accent" && "bg-accent",
            variant === "neutral" && "bg-ink-muted",
            variant === "warning" && "bg-warning",
            variant === "danger" && "bg-danger",
          )}
        />
      ) : null}
      {children}
    </span>
  );
}
