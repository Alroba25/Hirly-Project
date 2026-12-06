"use client";

import { Building2, UserRound } from "lucide-react";
import { motion } from "framer-motion";
import type { UserRole } from "@/types/auth";
import { cn } from "@/utils/cn";

export interface RoleSelectorProps {
  value: UserRole;
  onChange: (role: UserRole) => void;
  disabled?: boolean;
  error?: string;
  companyLabel?: string;
  candidateLabel?: string;
}

export function RoleSelector({
  value,
  onChange,
  disabled = false,
  error,
  companyLabel = "HR / Company",
  candidateLabel = "Candidate",
}: RoleSelectorProps) {
  const options: Array<{
    value: UserRole;
    label: string;
    icon: typeof Building2;
  }> = [
    { value: "company", label: companyLabel, icon: Building2 },
    { value: "candidate", label: candidateLabel, icon: UserRound },
  ];

  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-ink">Account type</span>
      <div
        role="radiogroup"
        aria-label="Account type"
        className={cn(
          "grid grid-cols-2 gap-1.5 rounded-xl border bg-canvas p-1",
          error ? "border-danger" : "border-line",
          disabled && "opacity-60",
        )}
      >
        {options.map((option) => {
          const Icon = option.icon;
          const isSelected = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={cn(
                "relative flex h-10 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
                "disabled:cursor-not-allowed",
                isSelected ? "text-ink" : "text-ink-muted hover:text-ink-secondary",
              )}
            >
              {isSelected ? (
                <motion.span
                  layoutId="hirely-auth-role-pill"
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-lg border border-line/80 bg-surface shadow-[0_1px_3px_rgba(23,32,51,0.08)]"
                />
              ) : null}
              <Icon
                className={cn(
                  "relative z-10 h-4 w-4",
                  isSelected ? "text-brand" : "text-ink-muted",
                )}
              />
              <span className="relative z-10">{option.label}</span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
