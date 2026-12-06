"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/utils/cn";

export type HirelyLoaderSize = "sm" | "md" | "lg";

const sizeMap: Record<HirelyLoaderSize, string> = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-22 w-22",
};

const CYCLE_DURATION = 2.4;
const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

function AnimatedHirelyMark({ size = "md" }: { size?: HirelyLoaderSize }) {
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const clipId = `hirely-loader-clip-${uid}`;
  const gradId = `hirely-loader-grad-${uid}`;
  const sheenId = `hirely-loader-sheen-${uid}`;

  return (
    <motion.div
      animate={
        prefersReducedMotion
          ? { opacity: [0.78, 1, 0.78] }
          : { scale: [1, 1, 1.035, 1] }
      }
      transition={{
        duration: prefersReducedMotion ? 1.8 : CYCLE_DURATION,
        times: prefersReducedMotion ? [0, 0.5, 1] : [0, 0.56, 0.72, 1],
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={cn(
        "relative flex items-center justify-center",
        sizeMap[size],
      )}
    >
      {/* Subtle ambient glow behind logo */}
      <motion.span
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? { opacity: 0.25 }
            : { opacity: [0.12, 0.38, 0.45, 0.14], scale: [0.92, 1.06, 1.08, 0.94] }
        }
        transition={{
          duration: CYCLE_DURATION,
          times: [0, 0.5, 0.72, 1],
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute inset-1 rounded-3xl bg-brand/30 blur-xl"
      />

      <svg
        viewBox="0 0 96 96"
        fill="none"
        aria-hidden="true"
        className="relative h-full w-full drop-shadow-[0_10px_22px_rgba(37,99,235,0.22)]"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x="4" y="4" width="88" height="88" rx="22" />
          </clipPath>
          <linearGradient id={gradId} x1="8" y1="6" x2="88" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="52%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={sheenId} x1="16" y1="8" x2="72" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Base unfilled blueprint frame */}
        <rect
          x="4"
          y="4"
          width="88"
          height="88"
          rx="22"
          fill="#EFF6FF"
          stroke="#BFDBFE"
          strokeWidth="2"
        />

        {/* Faint guide H visible before fill rises */}
        <path
          d="M28 24V63M64 24V58M28 43.5H64"
          stroke="#DBEAFE"
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Animated blue gradient energy fill rising from bottom to top */}
        <g clipPath={`url(#${clipId})`}>
          {prefersReducedMotion ? (
            <rect x="4" y="4" width="88" height="88" fill={`url(#${gradId})`} />
          ) : (
            <motion.rect
              x="4"
              width="88"
              height="92"
              fill={`url(#${gradId})`}
              initial={{ y: 94 }}
              animate={{ y: [94, 4, 4, 94] }}
              transition={{
                duration: CYCLE_DURATION,
                times: [0, 0.48, 0.86, 1],
                repeat: Infinity,
                ease: EASE_SMOOTH,
              }}
            />
          )}

          <path
            d="M26 4H70C82.15 4 92 13.85 92 26V42C69 33 43 31 4 46V26C4 13.85 13.85 4 26 4Z"
            fill={`url(#${sheenId})`}
          />
        </g>

        {/* Animated white H path draw */}
        {prefersReducedMotion ? (
          <path
            d="M28 24V63M64 24V58M28 43.5H64"
            stroke="#FFFFFF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <motion.path
            d="M28 24V63M64 24V58M28 43.5H64"
            stroke="#FFFFFF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{
              pathLength: [0, 1, 1, 0],
              opacity: [0.35, 1, 1, 0.2],
            }}
            transition={{
              duration: CYCLE_DURATION,
              times: [0.06, 0.46, 0.84, 1],
              repeat: Infinity,
              ease: EASE_SMOOTH,
            }}
          />
        )}

        {/* Animated curved Swoosh draw below H */}
        {prefersReducedMotion ? (
          <path
            d="M22 72.5C36.5 78.5 57.5 76.2 74.5 64.5"
            stroke="#FFFFFF"
            strokeOpacity="0.95"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
        ) : (
          <motion.path
            d="M22 72.5C36.5 78.5 57.5 76.2 74.5 64.5"
            stroke="#FFFFFF"
            strokeOpacity="0.96"
            strokeWidth="5.2"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{
              pathLength: [0, 0, 1, 1, 0],
              opacity: [0, 0.3, 1, 1, 0],
            }}
            transition={{
              duration: CYCLE_DURATION,
              times: [0, 0.18, 0.56, 0.85, 1],
              repeat: Infinity,
              ease: EASE_SMOOTH,
            }}
          />
        )}

        {/* Sparkle pop & glow top-right on fill completion */}
        {prefersReducedMotion ? (
          <path
            d="M75.5 14.5L77.4 20.1L83 22L77.4 23.9L75.5 29.5L73.6 23.9L68 22L73.6 20.1L75.5 14.5Z"
            fill="#FFFFFF"
          />
        ) : (
          <motion.path
            d="M75.5 14.5L77.4 20.1L83 22L77.4 23.9L75.5 29.5L73.6 23.9L68 22L73.6 20.1L75.5 14.5Z"
            fill="#FFFFFF"
            style={{ transformOrigin: "75.5px 22px" }}
            initial={{ scale: 0, opacity: 0, rotate: -24 }}
            animate={{
              scale: [0, 0, 1.24, 1, 1, 0],
              opacity: [0, 0, 1, 1, 1, 0],
              rotate: [-24, -24, 8, 0, 0, 0],
            }}
            transition={{
              duration: CYCLE_DURATION,
              times: [0, 0.44, 0.6, 0.7, 0.86, 1],
              repeat: Infinity,
              ease: EASE_SMOOTH,
            }}
          />
        )}
      </svg>
    </motion.div>
  );
}

export interface HirelyLoaderProps {
  size?: HirelyLoaderSize;
  showWordmark?: boolean;
  label?: string;
  className?: string;
}

export function HirelyLoader({
  size = "md",
  showWordmark = false,
  label,
  className,
}: HirelyLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label ?? "Loading Hirely"}
      className={cn("inline-flex flex-col items-center justify-center select-none", className)}
    >
      <AnimatedHirelyMark size={size} />

      {showWordmark ? (
        <span className="mt-4 font-display text-xl font-extrabold tracking-[-0.035em] text-ink">
          Hirely
        </span>
      ) : null}

      {label ? (
        <span className="mt-1.5 text-xs font-medium text-ink-muted">{label}</span>
      ) : null}
    </div>
  );
}

export function HirelyFullScreenLoader({
  label,
  showWordmark = true,
}: {
  label?: string;
  showWordmark?: boolean;
}) {
  return (
    <div className="hirely-grid-bg flex min-h-screen w-full flex-col items-center justify-center bg-canvas px-4">
      <HirelyLoader size="lg" showWordmark={showWordmark} label={label} />
    </div>
  );
}

export function HirelyInlineLoader({
  size = "sm",
  label,
  className,
}: {
  size?: Exclude<HirelyLoaderSize, "lg">;
  label?: string;
  className?: string;
}) {
  return (
    <HirelyLoader
      size={size}
      showWordmark={false}
      label={label}
      className={cn("py-2", className)}
    />
  );
}
