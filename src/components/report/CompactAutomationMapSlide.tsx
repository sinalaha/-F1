"use client";

import { cn } from "@/lib/utils";
import type { AutomationMapStep } from "@/lib/report/automation-map";

interface CompactAutomationMapSlideProps {
  steps: AutomationMapStep[];
  className?: string;
}

export function CompactAutomationMapSlide({ steps, className }: CompactAutomationMapSlideProps) {
  const row1 = steps.slice(0, 4);
  const row2 = steps.slice(4, 8);

  return (
    <div className={cn("relative w-full max-w-5xl mx-auto", className)}>
      <p className="text-center text-[11px] text-white/35 mb-4 max-w-2xl mx-auto">
        Поэтапный путь от диагностики до измеримого результата
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-3">
        {row1.map((step) => (
          <div
            key={step.step}
            className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-center"
          >
            <div className="text-lg mb-1">{step.emoji}</div>
            <p className="text-[10px] font-semibold text-white/85 leading-snug mb-1">{step.title}</p>
            <p className="text-[8px] text-white/35 uppercase tracking-wide">Результат</p>
            <p className="text-[9px] text-primary/90">{step.result}</p>
            {step.items[0] && (
              <p className="text-[8px] text-white/45 mt-1.5 leading-snug line-clamp-2">{step.items[0].text}</p>
            )}
          </div>
        ))}
      </div>
      <div className="hidden sm:flex justify-center mb-2 text-primary/40 text-xs" aria-hidden>
        ↓
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {row2.map((step) => (
          <div
            key={step.step}
            className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-center"
          >
            <div className="text-lg mb-1">{step.emoji}</div>
            <p className="text-[10px] font-semibold text-white/85 leading-snug mb-1">{step.title}</p>
            <p className="text-[8px] text-white/35 uppercase tracking-wide">Результат</p>
            <p className="text-[9px] text-primary/90">{step.result}</p>
            {step.items[0] && (
              <p className="text-[8px] text-white/45 mt-1.5 leading-snug line-clamp-2">{step.items[0].text}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
