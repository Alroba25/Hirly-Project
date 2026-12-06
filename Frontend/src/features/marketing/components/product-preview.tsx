"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  FileSearch,
  FileText,
  Play,
  Quote,
  Sparkles,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "@/utils/cn";

type PreviewTabId = "questions" | "interview" | "evaluation";

interface PreviewTab {
  id: PreviewTabId;
  label: string;
  shortLabel: string;
  icon: typeof FileSearch;
}

const previewTabs: PreviewTab[] = [
  { id: "questions", label: "CV-Based Questions", shortLabel: "CV Questions", icon: FileSearch },
  { id: "interview", label: "Video Micro-Interview", shortLabel: "Micro-Interview", icon: Video },
  { id: "evaluation", label: "Evidence-Based Screening", shortLabel: "AI Evidence", icon: BarChart3 },
];

export function ProductPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("questions");

  return (
    <div className="relative mx-auto mt-12 max-w-5xl">
      {/* Subtle brand glow behind frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -top-8 -bottom-6 rounded-[2rem] bg-gradient-to-tr from-brand/12 via-transparent to-accent/14 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-3xl border border-line-strong/80 bg-surface shadow-[0_24px_70px_-20px_rgba(23,32,51,0.16)]">
        {/* Top window bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-subtle/90 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            </div>
            <div className="hidden h-4 w-px bg-line sm:block" />
            <span className="font-mono text-xs font-medium text-ink-muted">
              Hirely Workspace — Illustrative Preview
            </span>
          </div>

          <Badge variant="accent" dot>
            Interactive Walkthrough
          </Badge>
        </div>

        {/* Interactive mode switcher */}
        <div className="border-b border-line bg-surface px-4 py-3 sm:px-6">
          <div
            role="tablist"
            aria-label="Hirely platform preview modes"
            className="inline-flex w-full flex-wrap gap-1.5 rounded-xl bg-canvas p-1 sm:w-auto"
          >
            {previewTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-initial sm:text-sm",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                    isActive ? "text-ink" : "text-ink-muted hover:text-ink-secondary",
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="hirely-preview-tab"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-surface shadow-[0_1px_3px_rgba(23,32,51,0.08)]"
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      "relative z-10 h-4 w-4",
                      isActive ? "text-brand" : "text-ink-muted",
                    )}
                  />
                  <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                  <span className="relative z-10 sm:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Preview viewport */}
        <div className="p-5 sm:p-7">
          <AnimatePresence mode="wait">
            {activeTab === "questions" ? (
              <motion.div
                key="questions"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="grid gap-5 lg:grid-cols-12"
              >
                {/* Left: Role + CV context */}
                <div className="rounded-2xl border border-line bg-surface-subtle p-5 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      <FileText className="h-3.5 w-3.5 text-brand" />
                      Parsed CV Signals
                    </span>
                    <Badge variant="neutral">Sample Role</Badge>
                  </div>

                  <h3 className="mt-3 font-display text-base font-semibold text-ink">
                    Full-Stack Product Engineer
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    Hirely maps submitted CV experience directly against your role rubric so every
                    interview prompt explores relevant work.
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {[
                      { label: "Detected Experience", value: "Distributed APIs & React UI" },
                      { label: "Rubric Focus", value: "System trade-offs & ownership" },
                      { label: "Clarification Area", value: "Testing strategy at scale" },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs"
                      >
                        <span className="text-ink-muted">{row.label}</span>
                        <span className="font-semibold text-ink text-right">{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Generated questions */}
                <div className="rounded-2xl border border-line bg-surface p-5 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                      <Sparkles className="h-3.5 w-3.5" />
                      Generated Micro-Interview Prompts
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">3 focused prompts</span>
                  </div>

                  <div className="mt-4 space-y-3">
                    {[
                      {
                        tag: "Architecture",
                        duration: "2 min",
                        prompt:
                          "Walk through a caching or data-fetching bottleneck from a recent project and how you measured the fix.",
                      },
                      {
                        tag: "API Reliability",
                        duration: "2 min",
                        prompt:
                          "How did you handle validation, auth boundaries, and error recovery across frontend and backend layers?",
                      },
                      {
                        tag: "Quality & Delivery",
                        duration: "90 sec",
                        prompt:
                          "Describe a trade-off you made to ship on time without introducing long-term maintenance risk.",
                      },
                    ].map((item, index) => (
                      <div
                        key={item.tag}
                        className="rounded-xl border border-line bg-surface-subtle/70 p-4 transition-colors hover:border-brand/30"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-soft font-mono text-[11px] font-semibold text-brand">
                              0{index + 1}
                            </span>
                            <Badge variant="brand">{item.tag}</Badge>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                            <Clock className="h-3.5 w-3.5" />
                            {item.duration}
                          </span>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-ink">{item.prompt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : null}

            {activeTab === "interview" ? (
              <motion.div
                key="interview"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="grid gap-5 lg:grid-cols-12"
              >
                {/* Left: Async Video Micro-Interview player frame */}
                <div className="rounded-2xl border border-line bg-ink p-5 text-white lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      Question 02 of 03 · Async Video
                    </span>
                    <span className="font-mono text-xs text-white/70">01:18 / 02:00</span>
                  </div>

                  {/* Stylized response stage */}
                  <div className="relative mt-4 flex h-52 flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-slate-800 via-slate-900 to-ink p-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/90 text-white shadow-[0_12px_30px_rgba(37,99,235,0.45)]">
                      <Play className="ml-0.5 h-6 w-6 fill-current" />
                    </div>
                    <p className="mt-4 text-sm font-semibold text-white">
                      Structured Candidate Response View
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-slate-300">
                      Time-boxed prompts with synchronized transcript markers help reviewers jump
                      directly to key explanations.
                    </p>

                    {/* Audio waveform bars */}
                    <div className="mt-5 flex items-end gap-1" aria-hidden="true">
                      {[14, 24, 18, 30, 22, 28, 16, 26, 20, 32, 18, 22, 14, 24, 19, 12].map(
                        (height, idx) => (
                          <span
                            key={idx}
                            style={{ height: `${height}px` }}
                            className={cn(
                              "w-1 rounded-full",
                              idx < 10 ? "bg-accent" : "bg-white/25",
                            )}
                          />
                        ),
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span>Key moments indexed automatically</span>
                    <span className="font-mono text-accent">Transcript synced</span>
                  </div>
                </div>

                {/* Right: Synchronized transcript & review checklist */}
                <div className="rounded-2xl border border-line bg-surface-subtle p-5 lg:col-span-5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Reviewer Companion
                  </span>
                  <h3 className="mt-2 font-display text-base font-semibold text-ink">
                    Timestamped Highlights
                  </h3>

                  <div className="mt-4 space-y-3">
                    {[
                      {
                        time: "00:18",
                        label: "Problem framing",
                        note: "Clarifies latency constraints and failure modes before proposing a fix.",
                      },
                      {
                        time: "00:52",
                        label: "Implementation trade-off",
                        note: "Explains why structured schema validation was enforced at the API boundary.",
                      },
                    ].map((moment) => (
                      <div
                        key={moment.time}
                        className="rounded-xl border border-line bg-surface p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-ink">{moment.label}</span>
                          <span className="rounded bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-brand">
                            {moment.time}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                          {moment.note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : null}

            {activeTab === "evaluation" ? (
              <motion.div
                key="evaluation"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="grid gap-5 lg:grid-cols-12"
              >
                {/* Left: Rubric breakdown */}
                <div className="rounded-2xl border border-line bg-surface-subtle p-5 lg:col-span-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                      Rubric Alignment
                    </span>
                    <Badge variant="accent">Illustrative Rubric</Badge>
                  </div>

                  <div className="mt-4 space-y-3.5">
                    {[
                      {
                        criterion: "Technical Depth",
                        level: "Strong Evidence",
                        width: "w-[86%]",
                        tone: "bg-accent",
                      },
                      {
                        criterion: "System Communication",
                        level: "Clear & Structured",
                        width: "w-[80%]",
                        tone: "bg-brand",
                      },
                      {
                        criterion: "Role Competency Fit",
                        level: "Verified via Prompt",
                        width: "w-[74%]",
                        tone: "bg-brand",
                      },
                    ].map((row) => (
                      <div key={row.criterion} className="rounded-xl border border-line bg-surface p-3.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-ink">{row.criterion}</span>
                          <span className="font-medium text-ink-secondary">{row.level}</span>
                        </div>
                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-canvas">
                          <div className={cn("h-full rounded-full", row.width, row.tone)} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Evidence citation card */}
                <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 lg:col-span-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
                      <Quote className="h-3.5 w-3.5" />
                      Evidence-Backed Summary
                    </span>
                    <h3 className="mt-2 font-display text-base font-semibold text-ink">
                      Every score links back to candidate evidence
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                      Instead of opaque black-box rankings, Hirely pairs each rubric criterion with
                      supporting transcript excerpts and follow-up areas for the live interview.
                    </p>

                    <div className="mt-4 space-y-2.5">
                      {[
                        "Direct citations from video micro-interview responses",
                        "Consistent rubric criteria applied across every applicant",
                        "Suggested human follow-up topics for final-round interviews",
                      ].map((point) => (
                        <div key={point} className="flex items-start gap-2.5 text-xs text-ink">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                          <span>{point}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl border border-brand-border/70 bg-brand-soft/60 px-3.5 py-2.5 text-xs text-ink-secondary">
                    Final hiring decisions always remain with your team — Hirely organizes the
                    signal.
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
