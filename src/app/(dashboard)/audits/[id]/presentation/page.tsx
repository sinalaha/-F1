"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { cn, formatCurrency, getScoreLabel } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Zap } from "lucide-react";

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
    fetch(`/api/audits/${auditId}`)
      .then((r) => r.json())
      .then((data) => {
        const blocks = data.blocks || [];
        const findings = data.findings || [];
        const aiOutput = data.aiOutputs?.find((o: any) => o.type === "global_summary" && o.status === "completed");
        const aiResult = aiOutput?.output;

        const globalScore = blocks.length > 0
          ? Math.round(blocks.reduce((s: number, b: any) => s + (b.score || 0), 0) / blocks.length)
          : 0;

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
      <div className="min-h-screen flex items-center justify-center bg-[#0A0B0D]">
        <div className="animate-pulse text-white/50">Загрузка презентации...</div>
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

  return (
    <div className="min-h-screen bg-[#0A0B0D] text-white relative overflow-hidden select-none">
      {/* Exit button */}
      <button
        onClick={() => router.push(`/audits/${auditId}/results`)}
        className="absolute top-6 right-6 z-50 h-10 w-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
      >
        <X className="h-5 w-5" />
      </button>

      {/* Slide counter */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4">
        <button
          onClick={() => setCurrentSlide((p) => Math.max(0, p - 1))}
          disabled={currentSlide === 0}
          className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={cn(
                "h-2 rounded-full transition-all",
                i === currentSlide ? "w-8 bg-primary" : "w-2 bg-white/20 hover:bg-white/40"
              )}
            />
          ))}
        </div>
        <button
          onClick={() => setCurrentSlide((p) => Math.min(slides.length - 1, p + 1))}
          disabled={currentSlide === slides.length - 1}
          className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors disabled:opacity-30"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Slide content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -50 }}
          transition={{ duration: 0.3 }}
          className="min-h-screen flex items-center justify-center p-16"
        >
          {slide.type === "title" && (
            <div className="text-center">
              <div className="text-sm uppercase tracking-[0.3em] text-white/40 mb-8">AI Automation Agency</div>
              <h1 className="font-display text-5xl md:text-7xl font-bold mb-6">{slide.title}</h1>
              <div className="text-2xl text-primary font-display">{slide.content.companyName}</div>
              <div className="text-white/40 mt-4">{slide.content.date}</div>
            </div>
          )}

          {slide.type === "score" && (
            <div className="text-center">
              <h2 className="font-display text-3xl font-bold mb-12 text-white/80">{slide.title}</h2>
              <div
                className="text-[120px] font-bold font-display leading-none mb-4"
                style={{ color: getScoreColorValue(slide.content.score) }}
              >
                {slide.content.score}
              </div>
              <div className="text-xl text-white/60">из 100</div>
              <div
                className="text-lg mt-4 font-medium"
                style={{ color: getScoreColorValue(slide.content.score) }}
              >
                {getScoreLabel(slide.content.score)}
              </div>
            </div>
          )}

          {slide.type === "blocks" && (
            <div className="w-full max-w-3xl">
              <h2 className="font-display text-3xl font-bold mb-10 text-center text-white/80">{slide.title}</h2>
              <div className="space-y-4">
                {slide.content.blocks.map((b: any, i: number) => (
                  <div key={i} className="flex items-center gap-4">
                    <span className="text-white/60 text-lg w-64 text-right">{b.title}</span>
                    <div className="flex-1 h-8 bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${b.score}%` }}
                        transition={{ duration: 0.8, delay: i * 0.1 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: getScoreColorValue(b.score) }}
                      />
                    </div>
                    <span className="text-2xl font-bold font-display w-16" style={{ color: getScoreColorValue(b.score) }}>
                      {b.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "findings" && (
            <div className="w-full max-w-3xl">
              <h2 className="font-display text-3xl font-bold mb-10 text-center text-white/80">{slide.title}</h2>
              <div className="space-y-4">
                {slide.content.findings.map((f: any, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.15 }}
                    className="rounded-xl bg-white/5 border border-red-500/20 p-6"
                  >
                    <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
                    {f.description && <p className="text-white/60 text-sm">{f.description}</p>}
                    {f.impactMoney && (
                      <div className="mt-3 text-red-400 font-semibold">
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
              <h2 className="font-display text-3xl font-bold mb-10 text-center text-white/80">{slide.title}</h2>
              <div className="space-y-4">
                {slide.content.points.map((p: string, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.15 }}
                    className="flex items-center gap-4 rounded-xl bg-white/5 border border-primary/20 p-5"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Zap className="h-5 w-5 text-primary" />
                    </div>
                    <span className="text-lg">{p}</span>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "actions" && (
            <div className="w-full max-w-3xl">
              <h2 className="font-display text-3xl font-bold mb-10 text-center text-white/80">{slide.title}</h2>
              <div className="space-y-4">
                {slide.content.actions.map((a: any, i: number) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.15 }}
                    className="rounded-xl bg-white/5 border border-white/10 p-6"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <span className={cn(
                        "px-2 py-0.5 rounded text-xs font-bold",
                        a.priority === "p1" ? "bg-red-500/20 text-red-400" : a.priority === "p2" ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"
                      )}>
                        {a.priority.toUpperCase()}
                      </span>
                      <h3 className="text-lg font-semibold">{a.title}</h3>
                    </div>
                    <p className="text-white/50 text-sm ml-14">{a.rationale}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {slide.type === "cta" && (
            <div className="text-center max-w-2xl">
              <h2 className="font-display text-4xl md:text-5xl font-bold mb-8">{slide.title}</h2>
              <p className="text-xl text-white/70 leading-relaxed mb-12">{slide.content.text}</p>
              <div className="inline-flex items-center gap-3 rounded-2xl bg-primary px-10 py-5 text-primary-foreground">
                <Zap className="h-6 w-6" />
                <span className="text-xl font-bold font-display">Записаться на стратегическую сессию</span>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
