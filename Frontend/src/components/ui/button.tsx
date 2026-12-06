import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "accent" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white shadow-[var(--shadow-primary)] hover:bg-brand-hover hover:shadow-[0_10px_24px_-4px_rgba(37,99,235,0.45)] active:bg-blue-800 active:translate-y-[0.5px]",
  secondary:
    "bg-ink text-white hover:bg-brand hover:shadow-[var(--shadow-primary)] active:bg-brand-hover active:translate-y-[0.5px]",
  outline:
    "border border-line-strong bg-surface text-ink hover:border-brand hover:bg-brand-soft hover:text-brand active:bg-brand-soft/80 active:translate-y-[0.5px]",
  ghost:
    "bg-transparent text-ink-secondary hover:bg-brand-soft hover:text-brand active:bg-brand-soft/80",
  accent:
    "bg-accent text-white hover:bg-brand hover:shadow-[var(--shadow-primary)] active:bg-brand-hover active:translate-y-[0.5px]",
  danger:
    "bg-danger text-white hover:bg-red-600 hover:shadow-[0_8px_18px_-4px_rgba(239,68,68,0.35)] active:bg-red-700 active:translate-y-[0.5px]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm rounded-lg gap-1.5",
  md: "h-11 px-5 text-sm rounded-xl gap-2",
  lg: "h-12 px-6 text-[15px] rounded-xl gap-2.5",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex items-center justify-center whitespace-nowrap font-semibold tracking-[-0.01em] transition-all duration-150 select-none cursor-pointer",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
    "disabled:pointer-events-none disabled:opacity-55",
    variantStyles[variant],
    sizeStyles[size],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  isLoading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    fullWidth = false,
    isLoading = false,
    leftIcon,
    rightIcon,
    className,
    children,
    disabled,
    type = "button",
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
});
