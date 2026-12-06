import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    helperText,
    error,
    leftAdornment,
    rightAdornment,
    className,
    id,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className="w-full space-y-1.5">
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <div className="relative flex items-center">
        {leftAdornment ? (
          <span className="pointer-events-none absolute left-3.5 flex items-center text-ink-muted">
            {leftAdornment}
          </span>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? messageId : undefined}
          className={cn(
            "h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted/80",
            "transition-colors duration-150",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand",
            "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted",
            error
              ? "border-danger focus-visible:border-danger focus-visible:ring-danger/20"
              : "border-line hover:border-line-strong",
            Boolean(leftAdornment) && "pl-10",
            Boolean(rightAdornment) && "pr-10",
            className,
          )}
          {...props}
        />

        {rightAdornment ? (
          <span className="absolute right-3.5 flex items-center text-ink-muted">
            {rightAdornment}
          </span>
        ) : null}
      </div>

      {error ? (
        <p id={messageId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : helperText ? (
        <p id={messageId} className="text-xs text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
