"use client";

import { cn } from "@/lib/utils";
import { BRAND_HEX } from "@/constants/brand";
import { buildFinalAuditReportSections } from "@/lib/report/final-audit-report";
import type { ReportData } from "@/lib/report/report-types";
import { ClipboardCheck } from "lucide-react";

interface FinalAuditReportBlockProps {
  data: ReportData;
  className?: string;
  /** На странице «Резюме» — без повторного заголовка секции */
  embedded?: boolean;
}

export function FinalAuditReportBlock({ data, className, embedded = false }: FinalAuditReportBlockProps) {
  const report = buildFinalAuditReportSections(data);

  return (
    <div className={cn(embedded ? "mt-8 pt-6 border-t border-white/10" : "py-4", className)}>
      <h2
        className={cn(
          "font-semibold text-white border-b-2 pb-2 mb-6 flex items-center gap-2",
          embedded ? "text-base" : "text-lg"
        )}
        style={{ borderColor: BRAND_HEX.accent }}
      >
        <ClipboardCheck className="h-5 w-5 text-primary shrink-0" />
        Итоговый отчёт о проделанной работе
      </h2>
      <div className="rounded-lg border border-white/10 bg-white/[0.04] p-4 mb-5">
        <p className="text-sm text-white/60 leading-relaxed">{report.intro}</p>
      </div>
      {report.sections.map((section) => (
        <div key={section.heading} className="rounded-lg border border-white/10 bg-white/[0.04] p-4 mb-4">
          <p className="text-[10px] uppercase tracking-wider text-white/40 mb-3">{section.heading}</p>
          <ul className="space-y-2">
            {section.items.map((item) => (
              <li key={item} className="text-xs text-white/65 flex gap-2 leading-relaxed">
                <span className="text-primary shrink-0">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div
        className="p-4 rounded-lg border border-primary/30 bg-primary/10"
        style={{ boxShadow: "0 0 24px rgba(139,92,246,0.15)" }}
      >
        <p className="text-[10px] uppercase tracking-wider text-primary/80 mb-2">Итоговый вывод</p>
        <p className="text-sm text-white/85 leading-relaxed">{report.conclusion}</p>
      </div>
    </div>
  );
}
