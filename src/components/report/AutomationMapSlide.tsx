"use client";

import { cn } from "@/lib/utils";
import { BRAND_HEX } from "@/constants/brand";
import type { AutomationMapStep } from "@/lib/report/automation-map";

function MapStepCard({ step, row }: { step: AutomationMapStep; row: 0 | 1 }) {
  return (
    <div
      className="relative flex flex-col items-center group"
      style={{ animationDelay: `${(step.step - 1) * 80}ms` }}
    >
      <span
        className="absolute -top-1 left-1/2 -translate-x-1/2 text-[52px] font-bold leading-none text-white/[0.04] select-none pointer-events-none"
        aria-hidden
      >
        {step.step}
      </span>
      <div
        className={cn(
          "relative z-10 w-11 h-11 rounded-xl flex items-center justify-center text-xl mb-2",
          "border border-white/15 bg-white/[0.06] backdrop-blur-sm",
          "shadow-[0_0_16px_rgba(139,92,246,0.2)]",
          "group-hover:shadow-[0_0_24px_rgba(139,92,246,0.45)] group-hover:scale-105 transition-all duration-300"
        )}
      >
        {step.emoji}
      </div>
      <div
        className={cn(
          "relative z-10 w-full rounded-xl border border-white/10 bg-white/[0.05] backdrop-blur-sm p-2.5",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
          "group-hover:border-primary/35 transition-colors duration-300",
          row === 1 && "mt-0"
        )}
      >
        <p className="text-[11px] font-semibold text-white/90 leading-snug mb-1.5">{step.title}</p>
        <p className="text-[9px] text-white/40 uppercase tracking-wide">Результат</p>
        <p className="text-[10px] text-primary/90 font-medium">{step.result}</p>
        <ul className="mt-2 space-y-1 border-t border-white/8 pt-2">
          {step.items.map((item) => (
            <li key={item.text} className="text-[9px] text-white/55 leading-snug flex gap-1">
              <span className="shrink-0">{item.emoji}</span>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

interface AutomationMapSlideProps {
  steps: AutomationMapStep[];
  className?: string;
}

export function AutomationMapSlide({ steps, className }: AutomationMapSlideProps) {
  const row1 = steps.slice(0, 4);
  const row2 = steps.slice(4, 8);

  return (
    <div className={cn("relative py-2", className)}>
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none hidden sm:block"
        viewBox="0 0 800 320"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="mapPathGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={BRAND_HEX.accent} stopOpacity="0.6" />
            <stop offset="50%" stopColor="#00D084" stopOpacity="0.5" />
            <stop offset="100%" stopColor={BRAND_HEX.accent} stopOpacity="0.6" />
          </linearGradient>
        </defs>
        <path
          d="M 60 70 H 740 M 740 70 Q 780 70 780 110 Q 780 150 740 150 H 60"
          fill="none"
          stroke="url(#mapPathGrad)"
          strokeWidth="2"
          strokeDasharray="6 4"
          className="opacity-70"
        />
        {[60, 280, 500, 720].map((x, i) => (
          <circle key={i} cx={x} cy={70} r="4" fill={BRAND_HEX.accent} opacity="0.8" />
        ))}
        {[720, 500, 280, 60].map((x, i) => (
          <circle key={`b${i}`} cx={x} cy={150} r="4" fill="#00D084" opacity="0.8" />
        ))}
      </svg>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 relative z-10 mb-6 sm:mb-10">
        {row1.map((step) => (
          <MapStepCard key={step.step} step={step} row={0} />
        ))}
      </div>

      <div className="hidden sm:flex justify-end pr-[6%] -mt-2 mb-1" aria-hidden>
        <div className="w-8 h-8 rounded-full border-2 border-dashed border-primary/40 flex items-center justify-center text-primary/60 text-xs">
          ↓
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-2 relative z-10">
        {row2.map((step) => (
          <MapStepCard key={step.step} step={step} row={1} />
        ))}
      </div>
    </div>
  );
}
