"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { cn, formatCurrency, getScoreLabel } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Zap, ExternalLink, TrendingDown, ArrowUpRight } from "lucide-react";
import { calculateResults } from "@/lib/calculator/engine";
import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";

interface SlideData {
  type: string;
  title: string;
  content: any;
}

export default function PresentationPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.id as string;

  const [slides, setSlides] = useState<SlideData[]>([]);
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
        const aiResult = aiOutput?.output;

        const globalScore = blocks.length > 0
          ? Math.round(blocks.reduce((s: number, b: any) => s + (b.score || 0), 0) / blocks.length)
          : 0;

        const calcInputs = { ...DEFAULT_CALCULATOR_INPUTS };
        if (Array.isArray(savedInputs)) {
          for (const inp of savedInputs) {
            if (inp.key in calcInputs) {
              (calcInputs as any)[inp.key] = inp.value;
            }
          }
        }
        const calcResults = calculateResults(calcInputs, data.periodMode || "month");

        const generatedSlides: SlideData[] = [
          {
            type: "title",
            title: "Аудит эффективности бизнеса",
            content: { companyName: data.client?.companyName, date: new Date().toLocaleDateString("ru-RU") },
          },
          {
            type: "score",
            title: "Общий балл",
            content: { score: globalScore },
          },
          {
            type: "blocks",
            title: "Оценки по направлениям",
            content: { blocks: blocks.map((b: any) => ({ title: b.blockTemplate.title, score: b.score || 0 })) },
          },
        ];

        const p1Findings = findings.filter((f: any) => f.priority === "p1");
        if (p1Findings.length > 0) {
          generatedSlides.push({
            type: "findings",
            title: "Критические находки",
            content: { findings: p1Findings },
          });
        }

        if (aiResult?.automation_points) {
          generatedSlides.push({
            type: "automation",
            title: "Точки автоматизации",
            content: { points: aiResult.automation_points },
          });
        }

        if (aiResult?.priority_actions) {
          generatedSlides.push({
            type: "actions",
            title: "Приоритетные действия",
            content: { actions: aiResult.priority_actions },
          });
        }

        generatedSlides.push({
          type: "financial",
          title: "Финансовый эффект",
          content: {
            totalLoss: calcResults.total_estimated_loss,
            savingBase: calcResults.automation_saving_base,
            roi: calcResults.roi,
            paybackMonths: calcResults.payback_months,
            costOfInactionYear: calcResults.cost_of_inaction_year,
            lostRevenue: calcResults.lost_revenue,
            manualWorkCost: calcResults.manual_work_cost,
            ownerTimeCost: calcResults.owner_time_cost,
            errorLoss: calcResults.error_loss,
            reportingCost: calcResults.reporting_cost,
          },
        });

        generatedSlides.push({
          type: "cta",
          title: "Следующий шаг",
          content: {
            text: aiResult?.sales_transition || "Готовы устранить потери и автоматизировать ключевые процессы?",
          },
        });

        setSlides(generatedSlides);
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

      {/* Exit button */}
      <button
        onClick={() => router.push(`/audits/${auditId}/results`)}
        className="absolute top-6 right-6 z-50 h-10 w-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-colors"
        title="ESC для выхода"
      >
        <X className="h-5 w-5 text-white/60" />
      </button>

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
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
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
                        animate={{ width: `${b.score}%` }}
                        transition={{ duration: 0.8, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: getScoreColorValue(b.score) }}
                      />
                    </div>
                    <span className="text-xl font-bold font-mono w-12 text-right" style={{ color: getScoreColorValue(b.score) }}>
                      {b.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "findings" && (
            <div className="w-full max-w-3xl">
              <h2 className="text-2xl font-semibold mb-10 text-center text-white/60">{slide.title}</h2>
              <div className="space-y-3">
                {slide.content.findings.map((f: any, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-xl bg-white/[0.03] border border-red-500/15 p-6"
                  >
                    <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                    {f.description && <p className="text-white/50 text-sm leading-relaxed">{f.description}</p>}
                    {f.impactMoney && (
                      <div className="mt-3 text-red-400 font-semibold font-mono text-sm">
                        Потери: ~{formatCurrency(f.impactMoney)}
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "automation" && (
            <div className="w-full max-w-3xl">
              <h2 className="text-2xl font-semibold mb-10 text-center text-white/60">{slide.title}</h2>
              <div className="space-y-3">
                {slide.content.points.map((p: string, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
                    className="flex items-center gap-4 rounded-xl bg-white/[0.03] border border-primary/15 p-5"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                      <Zap className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-base leading-relaxed">{p}</span>
                  </motion.div>
                ))}
              </div>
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
              <h2 className="text-2xl font-semibold mb-10 text-center text-white/60">{slide.title}</h2>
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
                    ~{formatCurrency(slide.content.savingBase)}
                  </div>
                </motion.div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl bg-white/[0.03] border border-white/8 p-6 text-center"
                >
                  <div className="text-white/40 text-sm mb-2">ROI</div>
                  <div className={cn("text-4xl font-bold font-mono", slide.content.roi > 0 ? "text-[#00D084]" : "text-red-400")}>
                    {Math.round(slide.content.roi * 100)}%
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-xl bg-white/[0.03] border border-white/8 p-6 text-center"
                >
                  <div className="text-white/40 text-sm mb-2">Окупаемость</div>
                  <div className="text-4xl font-bold font-mono text-primary">
                    {slide.content.paybackMonths.toFixed(1)} <span className="text-lg">мес</span>
                  </div>
                </motion.div>
              </div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl bg-red-500/[0.04] border border-red-500/10 p-5 text-center"
              >
                <div className="text-white/40 text-sm mb-1">Стоимость бездействия за год</div>
                <div className="text-2xl font-bold font-mono text-red-400">
                  ~{formatCurrency(slide.content.costOfInactionYear)}
                </div>
              </motion.div>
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
                href="https://ai-delivery.shop/#contact"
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
