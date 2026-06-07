"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { cn, formatCurrency, getScoreLabel } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Zap, ExternalLink, TrendingDown, ArrowUpRight, AlertTriangle, Map, FileDown, BookOpen } from "lucide-react";
import { calculateResults } from "@/lib/calculator/engine";
import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";
import { buildPresentationSlides, type PresentationSlide } from "@/lib/report/presentation-slides";
import { REPORT_CTA_URL } from "@/lib/report/report-html-sections";
import type { AiGenerationResult } from "@/types/ai";
import { CompactAutomationMapSlide } from "@/components/report/CompactAutomationMapSlide";

export default function PresentationPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.id as string;

  const [slides, setSlides] = useState<PresentationSlide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/audits/${auditId}`).then((r) => r.json()),
      fetch(`/api/audits/${auditId}/calculator`).then((r) => r.json()),
    ]).then(([data, savedInputs]) => {
        const blocks = data.blocks || [];
        const findings = data.findings || [];
        const aiOutput = data.aiOutputs?.find((o: any) => o.type === "global_summary" && o.status === "completed");
        const aiResult = aiOutput?.output as AiGenerationResult | undefined;

        const calcInputs = { ...DEFAULT_CALCULATOR_INPUTS };
        if (Array.isArray(savedInputs)) {
          for (const inp of savedInputs) {
            if (inp.key in calcInputs) {
              (calcInputs as any)[inp.key] = inp.value;
            }
          }
        }
        const calcResults = calculateResults(calcInputs, data.periodMode || "month");

        setSlides(
          buildPresentationSlides({
            companyName: data.client?.companyName || "Компания",
            date: new Date(data.completedAt || data.createdAt).toLocaleDateString("ru-RU"),
            blocks: blocks.map((b: any) => ({ title: b.blockTemplate.title, score: b.score ?? null })),
            findings,
            aiResult,
            calcResults,
          })
        );
        setLoading(false);
      });
  }, [auditId]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === " ") {
      setCurrentSlide((prev) => Math.min(prev + 1, slides.length - 1));
    } else if (e.key === "ArrowLeft") {
      setCurrentSlide((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Escape") {
      router.push(`/audits/${auditId}/results`);
    }
  }, [slides.length, router, auditId]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-primary animate-save-pulse" />
          <span className="text-white/40 text-sm">Загрузка презентации...</span>
        </div>
      </div>
    );
  }

  const slide = slides[currentSlide];
  if (!slide) return null;

  function getScoreColorValue(score: number): string {
    if (score < 40) return "#FF4444";
    if (score < 60) return "#FFB800";
    if (score < 80) return "#FF8C00";
    return "#00D084";
  }

  const progressPct = ((currentSlide + 1) / slides.length) * 100;

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden select-none">
      {/* Top progress bar */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-white/5 z-50">
        <div
          className="h-full bg-primary transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="absolute top-6 right-6 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => router.push(`/audits/${auditId}/report`)}
          className="hidden sm:flex items-center gap-2 rounded-full bg-primary/15 border border-primary/25 px-4 py-2 text-sm text-primary hover:bg-primary/25 transition-colors"
        >
          <FileDown className="h-4 w-4 shrink-0" />
          PDF-отчёт
        </button>
        <button
          type="button"
          onClick={() => router.push(`/audits/${auditId}/results`)}
          className="h-10 w-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
          title="ESC для выхода"
        >
          <X className="h-5 w-5 text-white/60" />
        </button>
      </div>

      {/* Navigation */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4">
        <button
          onClick={() => setCurrentSlide((p) => Math.max(0, p - 1))}
          disabled={currentSlide === 0}
          className="h-9 w-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors disabled:opacity-20"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                i === currentSlide ? "w-8 bg-primary" : "w-1.5 bg-white/15 hover:bg-white/30"
              )}
            />
          ))}
        </div>
        <button
          onClick={() => setCurrentSlide((p) => Math.min(slides.length - 1, p + 1))}
          disabled={currentSlide === slides.length - 1}
          className="h-9 w-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors disabled:opacity-20"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Slide content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="min-h-screen flex items-center justify-center p-8 sm:p-16"
        >
          {slide.type === "title" && (
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 mb-12">
                <span className="text-primary font-bold text-xl tracking-tight">AI</span>
                <span className="font-semibold text-xl text-white tracking-tight">Delivery</span>
                <span className="text-white/20 mx-2">×</span>
                <span className="text-white/60 text-xl">{slide.content.companyName}</span>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold mb-6 tracking-tight">{slide.title}</h1>
              <div className="text-white/30 mt-8 text-sm tracking-wider uppercase">{slide.content.date}</div>
            </div>
          )}

          {slide.type === "score" && (
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-12 text-white/60">{slide.title}</h2>
              <div className="relative inline-block mb-6">
                <svg viewBox="0 0 200 200" className="w-48 h-48 sm:w-64 sm:h-64">
                  <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                  <motion.circle
                    cx="100" cy="100" r="90" fill="none"
                    stroke={getScoreColorValue(slide.content.score)}
                    strokeWidth="8"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: "0 565.5" }}
                    animate={{ strokeDasharray: `${(slide.content.score / 100) * 565.5} 565.5` }}
                    transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                    transform="rotate(-90 100 100)"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <motion.span
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5, delay: 0.5 }}
                    className="text-6xl sm:text-7xl font-bold font-mono"
                    style={{ color: getScoreColorValue(slide.content.score) }}
                  >
                    {slide.content.score}
                  </motion.span>
                  <span className="text-white/30 text-sm">из 100</span>
                </div>
              </div>
              <div
                className="text-xl mt-4 font-medium"
                style={{ color: getScoreColorValue(slide.content.score) }}
              >
                {getScoreLabel(slide.content.score)}
              </div>
            </div>
          )}

          {slide.type === "blocks" && (
            <div className="w-full max-w-3xl">
              <h2 className="text-2xl font-semibold mb-10 text-center text-white/60">{slide.title}</h2>
              <div className="space-y-3">
                {slide.content.blocks.map((b: any, i: number) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-white/50 text-sm w-48 sm:w-64 text-right truncate">{b.title}</span>
                    <div className="flex-1 h-6 bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${b.score ?? 0}%` }}
                        transition={{ duration: 0.8, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: getScoreColorValue(b.score ?? 0) }}
                      />
                    </div>
                    <span className="text-xl font-bold font-mono w-12 text-right" style={{ color: getScoreColorValue(b.score ?? 0) }}>
                      {b.score ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "findings" && (
            <div className="w-full max-w-4xl max-h-[80vh] overflow-y-auto pr-2">
              <h2 className="text-2xl font-semibold mb-6 text-center text-white/60">{slide.title}</h2>
              {slide.content.summary && (
                <p className="text-sm text-white/45 leading-relaxed mb-6 text-center max-w-2xl mx-auto">
                  {String(slide.content.summary)}
                </p>
              )}
              {(slide.content.topProblems as string[])?.length > 0 && (
                <div className="mb-6 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <p className="text-xs uppercase tracking-wider text-white/30 mb-2">Главные проблемы</p>
                  <ul className="text-sm text-white/55 space-y-1 list-disc pl-4">
                    {(slide.content.topProblems as string[]).map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="space-y-4">
                {(slide.content.critical as any[])?.map((f: any, i: number) => (
                  <div key={`p1-${i}`} className="rounded-xl bg-white/[0.03] border border-red-500/20 p-5">
                    <div className="flex items-start gap-3 mb-2">
                      <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h3 className="text-base font-semibold">{f.title}</h3>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/25">P1</span>
                        </div>
                        {f.description && <p className="text-white/50 text-sm leading-relaxed">{f.description}</p>}
                        {f.recommendedActions?.length > 0 && (
                          <ul className="mt-3 text-xs text-white/40 list-disc pl-4 space-y-1">
                            {f.recommendedActions.map((a: string) => (
                              <li key={a}>{a}</li>
                            ))}
                          </ul>
                        )}
                        {f.impactMoney != null && (
                          <p className="mt-3 text-red-400 font-semibold font-mono text-sm">
                            Потери: ~{formatCurrency(f.impactMoney)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {(slide.content.important as any[])?.map((f: any, i: number) => (
                  <div key={`p2-${i}`} className="rounded-xl bg-white/[0.02] border border-yellow-500/15 p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold">{f.title}</h3>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400">P2</span>
                    </div>
                    {f.description && <p className="text-white/45 text-xs leading-relaxed">{f.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "roadmap" && (
            <div className="w-full max-w-3xl">
              <h2 className="text-2xl font-semibold mb-8 text-center text-white/60 flex items-center justify-center gap-2">
                <Map className="h-6 w-6 text-primary" />
                {slide.title}
              </h2>
              <div className="relative pl-2">
                <div className="absolute left-[18px] top-4 bottom-4 w-px bg-primary/30" />
                {(slide.content.steps as any[]).map((step: any) => (
                  <div key={step.phase} className="relative flex gap-4 pb-6 last:pb-0">
                    <div className="h-9 w-9 rounded-full bg-primary text-primary-foreground text-sm font-bold flex items-center justify-center shrink-0 z-10 border-2 border-background">
                      {step.phase}
                    </div>
                    <div className="flex-1 rounded-xl bg-white/[0.03] border border-primary/15 p-4">
                      <div className="flex flex-wrap items-baseline gap-2 mb-2">
                        <h3 className="font-semibold text-sm">{step.title}</h3>
                        <span className="text-xs text-white/35">{step.duration}</span>
                      </div>
                      <ul className="text-sm text-white/50 space-y-1.5">
                        {step.items.map((item: string) => (
                          <li key={item} className="flex gap-2">
                            <span className="text-primary">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "automation_map" && (
            <div className="w-full max-w-5xl">
              <h2 className="text-xl font-semibold mb-4 text-center text-white/60 flex items-center justify-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                {slide.title}
              </h2>
              <CompactAutomationMapSlide steps={slide.content.steps} />
            </div>
          )}

          {slide.type === "actions" && (
            <div className="w-full max-w-3xl">
              <h2 className="text-2xl font-semibold mb-10 text-center text-white/60">{slide.title}</h2>
              <div className="space-y-3">
                {slide.content.actions.map((a: any, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-xl bg-white/[0.03] border border-white/8 p-6"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span className={cn(
                        "px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
                        a.priority === "p1" ? "bg-red-500/10 text-red-400 border-red-500/20"
                          : a.priority === "p2" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                          : "bg-green-500/10 text-green-400 border-green-500/20"
                      )}>
                        {a.priority.toUpperCase()}
                      </span>
                      <h3 className="text-base font-semibold">{a.title}</h3>
                    </div>
                    <p className="text-white/40 text-sm ml-14 leading-relaxed">{a.rationale}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "financial" && (
            <div className="w-full max-w-3xl">
              <h2 className="text-2xl font-semibold mb-6 text-center text-white/60">{slide.title}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {[
                  { label: "Ежедневно", value: slide.content.lossBreakdown.daily },
                  { label: "Ежемесячно", value: slide.content.lossBreakdown.monthly },
                  { label: "Квартал", value: slide.content.lossBreakdown.quarterly },
                  { label: "Год", value: slide.content.lossBreakdown.yearly },
                ].map((item, i) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-xl bg-red-500/[0.06] border border-red-500/15 p-4 text-center"
                  >
                    <div className="text-white/40 text-xs mb-1">{item.label}</div>
                    <div className="text-lg font-bold font-mono text-red-400">~{formatCurrency(item.value)}</div>
                  </motion.div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl bg-red-500/[0.06] border border-red-500/15 p-6"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingDown className="h-4 w-4 text-red-400" />
                    <span className="text-white/40 text-sm">Потери за период</span>
                  </div>
                  <div className="text-3xl font-bold font-mono text-red-400">
                    ~{formatCurrency(slide.content.totalLoss)}
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl bg-[#00D084]/[0.06] border border-[#00D084]/15 p-6"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <ArrowUpRight className="h-4 w-4 text-[#00D084]" />
                    <span className="text-white/40 text-sm">Экономия (базовый)</span>
                  </div>
                  <div className="text-3xl font-bold font-mono text-[#00D084]">
                    ~{formatCurrency(slide.content.savingBaseYear)}
                  </div>
                  <div className="text-white/35 text-xs mt-1">в год (базовый сценарий)</div>
                </motion.div>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl bg-white/[0.03] border border-white/8 p-6 text-center"
              >
                <div className="text-white/40 text-sm mb-2">Стоимость бездействия</div>
                <div className="text-3xl font-bold font-mono text-red-400">
                  ~{formatCurrency(slide.content.costOfInactionYear)}
                </div>
                <div className="text-white/35 text-xs mt-1">в год</div>
              </motion.div>
            </div>
          )}

          {slide.type === "client_summary" && (
            <div className="w-full max-w-3xl max-h-[80vh] overflow-y-auto pr-2">
              <h2 className="text-2xl font-semibold mb-6 text-center text-white/60">{slide.title}</h2>
              <p className="text-base font-semibold text-white/95 mb-4 leading-snug text-center">{slide.content.headline}</p>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 mb-6">
                <p className="text-sm text-white/65 leading-relaxed whitespace-pre-line">{slide.content.overview}</p>
              </div>
              <p className="text-xs uppercase tracking-wider text-white/35 mb-3">Ключевые проблемы и точки роста</p>
              <div className="space-y-2 mb-5">
                {slide.content.steps.map((s: { emoji: string; title: string; action: string }, i: number) => (
                  <div key={s.title} className="flex gap-3 rounded-xl border border-white/8 bg-white/[0.03] p-3">
                    <span className="text-lg shrink-0">{s.emoji}</span>
                    <div>
                      <p className="text-sm font-semibold text-white/90">
                        {i + 1}. {s.title}
                      </p>
                      <p className="text-xs text-white/55 mt-0.5">{s.action}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 mb-4">
                <p className="text-xs uppercase tracking-wider text-white/35 mb-2">⚡ Быстрые победы</p>
                <ul className="space-y-1">
                  {slide.content.quickWins.map((w: string) => (
                    <li key={w} className="text-xs text-white/60 flex gap-2">
                      <span>💡</span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 mb-4">
                <p className="text-xs uppercase tracking-wider text-emerald-400/80 mb-1">📈 Прогнозируемый эффект</p>
                <p className="text-sm text-white/75">{slide.content.expectedOutcome}</p>
              </div>
              <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-center">
                <p className="text-sm text-white/85 leading-relaxed">
                  <span className="text-white/50">Следующий шаг: </span>
                  {slide.content.callToAction}
                </p>
              </div>
            </div>
          )}

          {slide.type === "cta" && (
            <div className="text-center max-w-2xl">
              <div className="flex items-center justify-center gap-2 mb-8">
                <span className="text-primary font-bold text-lg">AI</span>
                <span className="font-semibold text-lg">Delivery</span>
              </div>
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-8 tracking-tight">{slide.title}</h2>
              <p className="text-lg text-white/50 leading-relaxed mb-12">{slide.content.text}</p>
              <a
                href={REPORT_CTA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 rounded-xl bg-primary px-10 py-4 text-primary-foreground font-bold text-lg hover:bg-primary/90 transition-all btn-press shadow-glow"
              >
                <Zap className="h-5 w-5" />
                Обсудить внедрение
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
