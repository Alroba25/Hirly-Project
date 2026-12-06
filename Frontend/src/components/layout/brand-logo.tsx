import { useId } from "react";
import Link from "next/link";
import { cn } from "@/utils/cn";

export interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  /**
   * "full" renders icon + wordmark, "icon" renders icon only,
   * "responsive" hides the wordmark on very narrow screens (<380px) to preserve Navbar space.
   */
  variant?: "full" | "icon" | "responsive";
  showTagline?: boolean;
  className?: string;
}

const iconSizeClasses: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "h-8 w-8",
  md: "h-9 w-9",
  lg: "h-11 w-11",
};

const wordmarkSizeClasses: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "text-lg",
  md: "text-[21px]",
  lg: "text-2xl",
};

export function HirelyLogoMark({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `hirely-bg-${uid}`;
  const sheenId = `hirely-sheen-${uid}`;
  const swooshId = `hirely-swoosh-${uid}`;

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
      className={cn(
        "shrink-0 drop-shadow-[0_6px_14px_rgba(37,99,235,0.28)]",
        className,
      )}
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="88" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="52%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={sheenId} x1="16" y1="8" x2="72" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={swooshId} x1="20" y1="74" x2="76" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="88" height="88" rx="22" fill={`url(#${bgId})`} />
      <rect
        x="4.75"
        y="4.75"
        width="86.5"
        height="86.5"
        rx="21.25"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <path
        d="M26 4H70C82.15 4 92 13.85 92 26V42C69 33 43 31 4 46V26C4 13.85 13.85 4 26 4Z"
        fill={`url(#${sheenId})`}
      />
      <path
        d="M28 24V63M64 24V58M28 43.5H64"
        stroke="#FFFFFF"
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M22 72.5C36.5 78.5 57.5 76.2 74.5 64.5"
        stroke={`url(#${swooshId})`}
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <path
        d="M75.5 14.5L77.4 20.1L83 22L77.4 23.9L75.5 29.5L73.6 23.9L68 22L73.6 20.1L75.5 14.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  size = "md",
  variant = "full",
  showTagline = false,
  className,
}: BrandLogoProps) {
  const showWordmark = variant !== "icon";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <HirelyLogoMark className={iconSizeClasses[size]} />

      {showWordmark ? (
        <span
          className={cn(
            "flex flex-col leading-none",
            variant === "responsive" && "hidden min-[380px]:flex",
          )}
        >
          <span
            className={cn(
              "font-display font-extrabold tracking-[-0.035em] text-ink",
              wordmarkSizeClasses[size],
            )}
          >
            Hirely
          </span>
          {showTagline ? (
            <span className="mt-0.5 text-[11px] font-medium text-ink-muted">
              AI Hiring Intelligence
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="group inline-flex items-center rounded-xl transition-opacity duration-150 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2"
      aria-label="Hirely home"
    >
      {content}
    </Link>
  );
}
