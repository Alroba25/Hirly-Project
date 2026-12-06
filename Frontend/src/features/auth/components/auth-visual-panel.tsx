import { CheckCircle2, FileSearch, Sparkles, Video } from "lucide-react";

const skillAlignments = [
  {
    skill: "System & Frontend Architecture",
    level: "Strong Match",
    widthClass: "w-[88%]",
    barClass: "bg-accent",
  },
  {
    skill: "API Design & Reliability",
    level: "Verified",
    widthClass: "w-[82%]",
    barClass: "bg-brand",
  },
  {
    skill: "Structured Problem Framing",
    level: "High Clarity",
    widthClass: "w-[91%]",
    barClass: "bg-accent",
  },
];

export function AuthVisualPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-ink text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
      {/* Ambient brand lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-88 w-88 rounded-full bg-accent/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />

      {/* Top label */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          AI Candidate Overview
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          Illustrative Preview
        </span>
      </div>

      {/* Center AI Candidate Evaluation Card */}
      <div className="relative z-10 my-auto py-8">
        <div className="mx-auto max-w-md rounded-3xl border border-white/12 bg-white/[0.06] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-md">
          {/* Header with circular Match Score visualization */}
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                Sample Screening Card
              </span>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                Senior Product Engineer
              </h2>
              <p className="mt-0.5 text-xs text-slate-300">
                CV-based prompts · Async micro-interview
              </p>
            </div>

            {/* Circular SVG Match Ring */}
            <div className="relative flex h-18 w-18 shrink-0 items-center justify-center">
              <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="6"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  stroke="#16B88A"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray="163.36"
                  strokeDashoffset="22"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="font-display text-sm font-bold text-white">Fit</span>
                <span className="mt-0.5 font-mono text-[10px] text-accent">Rubric</span>
              </div>
            </div>
          </div>

          {/* Skill Alignment Indicators */}
          <div className="mt-5 space-y-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-slate-300">
                Skill Alignment Indicators
              </span>
              <span className="font-mono text-[11px] text-slate-400">Evidence-linked</span>
            </div>

            {skillAlignments.map((item) => (
              <div key={item.skill} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white/95">{item.skill}</span>
                  <span className="font-medium text-slate-300">{item.level}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                  <div className={`h-full rounded-full ${item.widthClass} ${item.barClass}`} />
                </div>
              </div>
            ))}
          </div>

          {/* Supporting signals */}
          <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200">
              <FileSearch className="h-4 w-4 shrink-0 text-blue-400" />
              <span>CV-tailored prompts</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-200">
              <Video className="h-4 w-4 shrink-0 text-accent" />
              <span>Transcript citations</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom messaging */}
      <div className="relative z-10 space-y-3">
        <p className="font-display text-2xl font-bold leading-snug tracking-tight text-white">
          Hire with structured clarity, from first application to final shortlist.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
            Consistent rubric scoring
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-accent" />
            Human-in-the-loop decisions
          </span>
        </div>
      </div>
    </div>
  );
}
