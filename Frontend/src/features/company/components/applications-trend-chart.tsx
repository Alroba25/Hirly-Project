"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import type { CompanyAnalyticsTrendPoint } from "@/features/company/types/company.types";
import { cn } from "@/utils/cn";

function formatShortUtcDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export interface ApplicationsTrendChartProps {
  trend: CompanyAnalyticsTrendPoint[];
}

export function ApplicationsTrendChart({ trend }: ApplicationsTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalLast30Days = trend.reduce((sum, item) => sum + item.count, 0);
  const maxCount = trend.reduce((max, item) => Math.max(max, item.count), 0);

  const firstDate = trend[0]?.date;
  const midDate = trend[Math.floor(trend.length / 2)]?.date;
  const lastDate = trend[trend.length - 1]?.date;
  const activePoint = hoveredIndex !== null ? trend[hoveredIndex] : null;

  return (
    <Card padding="lg">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Applications Trend (Last 30 Days)</CardTitle>
            <CardDescription>
              Daily candidate applications received across all company positions.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="brand">
              <TrendingUp className="h-3 w-3" />
              {totalLast30Days} in 30 days
            </Badge>
            {activePoint ? (
              <Badge variant="neutral" className="font-mono">
                {formatShortUtcDate(activePoint.date)}: {activePoint.count}
              </Badge>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {trend.length === 0 || totalLast30Days === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 px-4 py-8 text-center">
            <p className="text-sm font-medium text-ink">
              No applications recorded in the last 30 days
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Daily application activity will appear here automatically as candidates apply.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              role="img"
              aria-label={`Applications trend over the last ${trend.length} days, total ${totalLast30Days} applications`}
              className="flex h-40 items-end gap-1 rounded-xl border border-line bg-surface-subtle/50 px-3 pb-3 pt-6"
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {trend.map((point, index) => {
                const heightPercent =
                  maxCount > 0 ? Math.max((point.count / maxCount) * 100, point.count > 0 ? 8 : 2) : 2;
                const isHovered = hoveredIndex === index;

                return (
                  <div
                    key={point.date}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onFocus={() => setHoveredIndex(index)}
                    tabIndex={0}
                    title={`${formatShortUtcDate(point.date)}: ${point.count} ${point.count === 1 ? "application" : "applications"}`}
                    className="group relative flex h-full flex-1 items-end focus-visible:outline-none"
                  >
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={cn(
                        "w-full rounded-t-sm transition-all duration-150",
                        point.count === 0
                          ? "bg-line"
                          : isHovered
                            ? "bg-brand-hover"
                            : "bg-brand/80 group-hover:bg-brand",
                      )}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
              <span>{firstDate ? formatShortUtcDate(firstDate) : ""}</span>
              <span>{midDate ? formatShortUtcDate(midDate) : ""}</span>
              <span>{lastDate ? formatShortUtcDate(lastDate) : ""}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
