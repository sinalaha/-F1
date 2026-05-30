"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { cn, formatCurrency, getScoreLabel } from "@/lib/utils";
import { BRAND_HEX } from "@/constants/brand";
import {
  REPORT_VIEWER_PAGES,
  REPORT_SLIDE_GRADIENT,
  createEmptyDraft,
  type ReportData,
  type ReportEditableDraft,
  type ReportViewerPageId,
} from "@/lib/report/report-types";
import { loadReportDraft, saveReportDraft } from "@/lib/report/report-draft-storage";
import { generateReportHtml } from "@/lib/report/generate-report-html";
import { downloadAuditPdf } from "@/lib/report/download-pdf";
import { annualizeAutomationSaving } from "@/lib/calculator/engine";
import { AutomationMapSlide } from "@/components/report/AutomationMapSlide";
import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  Loader2,
  Pencil,
  Save,
  X,
  AlertTriangle,
  Map,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FinalAuditReportBlock } from "@/components/report/FinalAuditReportBlock";
import { getLossBreakdown } from "@/lib/calculator/loss-periods";

function scoreColorHex(score: number): string {
  if (score < 40) return "#FF4444";
  if (score < 60) return "#FFB800";
  if (score < 80) return "#FF8C00";
  return "#00D084";
}

interface ReportViewerProps {
  auditId: string;
  data: ReportData;
}

export function ReportViewer({ auditId, data }: ReportViewerProps) {
  const router = useRouter();
  const [pageIndex, setPageIndex] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [showReference, setShowReference] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [savedHint, setSavedHint] = useState("");
  const [draft, setDraft] = useState<ReportEditableDraft>(() => createEmptyDraft(data));

  useEffect(() => {
    const stored = loadReportDraft(auditId);
    setDraft(stored ?? createEmptyDraft(data));
  }, [auditId, data]);

  const patchDraft = useCallback((patch: Partial<ReportEditableDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const patchSectionNote = useCallback((pageId: ReportViewerPageId, value: string) => {
    setDraft((prev) => ({
      ...prev,
      sectionNotes: { ...prev.sectionNotes, [pageId]: value },
    }));
  }, []);

  const saveDraft = useCallback(() => {
    saveReportDraft(auditId, draft);
    setSavedHint("Черновик сохранён");
    setTimeout(() => setSavedHint(""), 2500);
  }, [auditId, draft]);

  const exportPdf = useCallback(async () => {
    setPdfLoading(true);
    try {
      await downloadAuditPdf(auditId, draft.companyName || data.companyName);
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Не удалось скачать PDF");
    } finally {
      setPdfLoading(false);
    }
  }, [auditId, draft.companyName, data.companyName]);

  const openPrintableReport = useCallback((autoPrint: boolean) => {
    const html = generateReportHtml(data);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const w = window.open(url, "_blank");
    if (w) {
      w.addEventListener(
        "load",
        () => {
          if (autoPrint) w.print();
          URL.revokeObjectURL(url);
        },
        { once: true }
      );
    } else {
      URL.revokeObjectURL(url);
    }
  }, [data]);

  const page = REPORT_VIEWER_PAGES[pageIndex];
  const p1 = useMemo(() => data.findings.filter((f) => f.priority === "p1"), [data.findings]);
  const p2 = useMemo(() => data.findings.filter((f) => f.priority === "p2"), [data.findings]);

  const go = useCallback((delta: number) => {
    setPageIndex((i) => Math.min(Math.max(0, i + delta), REPORT_VIEWER_PAGES.length - 1));
  }, []);

  useEffect(() => {
    if (pageIndex >= REPORT_VIEWER_PAGES.length) {
      setPageIndex(Math.max(0, REPORT_VIEWER_PAGES.length - 1));
    }
  }, [pageIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") router.push(`/audits/${auditId}/results`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, router, auditId]);

  const sectionTitle = "text-lg font-semibold text-white border-b-2 pb-2 mb-6";
  const mutedText = "text-sm text-white/55";
  const cardSurface = "rounded-lg border border-white/10 bg-white/[0.04] backdrop-blur-sm";

  const sectionNoteBlock = (pageId: ReportViewerPageId) => {
    const note = draft.sectionNotes[pageId] ?? "";
    if (!isEditing && !note) return null;
    return (
      <div className={cn("mt-6 pt-4 border-t border-white/10", cardSurface, "p-4")}>
        <p className="text-[10px] uppercase tracking-wider text-white/40 mb-2">
          Комментарий / дополнения
        </p>
        {isEditing ? (
          <Textarea
            value={note}
            onChange={(e) => patchSectionNote(pageId, e.target.value)}
            placeholder="Дополнения к разделу..."
            className="min-h-[88px] bg-white/5 border-white/15 text-white placeholder:text-white/30"
          />
        ) : (
          <p className={cn(mutedText, "whitespace-pre-wrap")}>{note}</p>
        )}
      </div>
    );
  };

  const renderPage = (id: ReportViewerPageId) => {
    switch (id) {
      case "cover":
        return (
          <div className="flex flex-col items-center justify-center text-center h-full min-h-[420px]">
            <p className="text-sm tracking-[0.25em] uppercase mb-10">
              <span style={{ color: BRAND_HEX.accent }}>AI</span> DELIVERY
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold mb-3">Аудит эффективности бизнеса</h1>
            {isEditing ? (
              <div className="w-full max-w-md space-y-3 mt-2">
                <Input value={draft.companyName} onChange={(e) => patchDraft({ companyName: e.target.value })} placeholder="Название компании" className="text-center bg-white/5 border-white/15 text-white" />
                <Input value={draft.contactName} onChange={(e) => patchDraft({ contactName: e.target.value })} placeholder="Контактное лицо" className="text-center bg-white/5 border-white/15 text-white" />
                <Input value={draft.date} onChange={(e) => patchDraft({ date: e.target.value })} placeholder="Дата" className="text-center bg-white/5 border-white/15 text-white" />
              </div>
            ) : (
              <>
                <p className="text-lg text-white/75">{draft.companyName}</p>
                <div className="w-14 h-1 rounded mt-8 mb-8 bg-primary shadow-[0_0_12px_rgba(139,92,246,0.6)]" />
                <p className="text-sm text-white/45">{draft.contactName ? `${draft.contactName} · ` : ""}{draft.date}</p>
              </>
            )}
            {sectionNoteBlock("cover")}
          </div>
        );
      case "score":
        return (
          <div className="py-4">
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>
              Общий балл эффективности
            </h2>
            <div className="flex flex-col items-center">
              <div
                className="w-32 h-32 rounded-full border-[5px] flex flex-col items-center justify-center mb-3 shadow-[0_0_24px_rgba(139,92,246,0.25)]"
                style={{ borderColor: scoreColorHex(data.globalScore) }}
              >
                <span className="text-4xl font-bold font-mono" style={{ color: scoreColorHex(data.globalScore) }}>
                  {data.globalScore}
                </span>
                <span className="text-xs text-white/40">из 100</span>
              </div>
              <p className="font-medium" style={{ color: scoreColorHex(data.globalScore) }}>
                {getScoreLabel(data.globalScore)}
              </p>
            </div>
            {(draft.executiveSummary || data.aiSummary?.global_summary || isEditing) && (
              <div className={cn("mt-8 p-4", cardSurface)}>
                <h3 className="text-sm font-semibold mb-2 text-white/90">Резюме</h3>
                {isEditing ? (
                  <Textarea
                    value={draft.executiveSummary}
                    onChange={(e) => patchDraft({ executiveSummary: e.target.value })}
                    placeholder="Резюме аудита..."
                    className="min-h-[100px] bg-white/5 border-white/15 text-white placeholder:text-white/30"
                  />
                ) : (
                  <p className={cn(mutedText, "leading-relaxed whitespace-pre-line")}>
                    {draft.executiveSummary || data.aiSummary?.global_summary}
                  </p>
                )}
              </div>
            )}
            {sectionNoteBlock("score")}
          </div>
        );
      case "blocks":
        return (
          <div className="py-4">
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>
              Оценки по направлениям
            </h2>
            <div className={cn("space-y-0 overflow-hidden", cardSurface)}>
              {data.blocks.map((b) => (
                <div key={b.title} className="flex items-center gap-3 px-4 py-3 border-b border-white/8 last:border-0">
                  <span className="text-sm text-white/75 flex-1">{b.title}</span>
                  <div className="w-24 h-1 bg-white/10 rounded overflow-hidden">
                    <div className="h-full rounded" style={{ width: `${b.score}%`, background: scoreColorHex(b.score) }} />
                  </div>
                  <span className="font-bold font-mono w-8 text-right" style={{ color: scoreColorHex(b.score) }}>
                    {b.score}
                  </span>
                </div>
              ))}
            </div>
            {sectionNoteBlock("blocks")}
          </div>
        );
      case "findings-critical":
        return (
          <div className="py-4">
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>
              Критические находки (P1)
            </h2>
            {p1.length === 0 ? (
              <p className={mutedText}>Критических находок не выявлено.</p>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {p1.map((f) => (
                  <article key={f.title} className="border-l-[3px] border-red-500 bg-red-500/[0.06] rounded-r-lg p-4 border border-red-500/15">
                    <div className="flex justify-between gap-2 mb-1">
                      <h3 className="font-semibold text-sm flex items-center gap-2 text-white/95">
                        <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                        {f.title}
                      </h3>
                      {f.impactMoney != null && (
                        <span className="text-xs font-mono text-red-400 shrink-0">~{formatCurrency(f.impactMoney)}</span>
                      )}
                    </div>
                    {f.description && <p className={cn(mutedText, "leading-relaxed mb-2")}>{f.description}</p>}
                    {f.recommendedActions.length > 0 && (
                      <ul className="text-xs text-white/50 list-disc pl-4 space-y-1">
                        {f.recommendedActions.map((a) => (
                          <li key={a}>{a}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            )}
            {sectionNoteBlock("findings-critical")}
          </div>
        );
      case "findings-important":
        return (
          <div className="py-4">
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>
              Важные находки (P2)
            </h2>
            {p2.length === 0 ? (
              <p className={mutedText}>Важных находок нет.</p>
            ) : (
              <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
                {p2.map((f) => (
                  <article key={f.title} className="border-l-[3px] border-yellow-500 bg-yellow-500/[0.06] rounded-r-lg p-4 border border-yellow-500/15">
                    <h3 className="font-semibold text-sm mb-1 text-white/95">{f.title}</h3>
                    {f.description && <p className={cn(mutedText, "leading-relaxed")}>{f.description}</p>}
                  </article>
                ))}
              </div>
            )}
            {sectionNoteBlock("findings-important")}
          </div>
        );
      case "financial":
        return data.financial ? (
          <div className="py-4">
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>
              Финансовый эффект
            </h2>
            {(() => {
              const loss = getLossBreakdown(data.financial.cost_of_inaction_year);
              return (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                  {[
                    { label: "Ежедневно", value: loss.daily },
                    { label: "Ежемесячно", value: loss.monthly },
                    { label: "Квартал", value: loss.quarterly },
                    { label: "Год", value: loss.yearly },
                  ].map((item) => (
                    <div key={item.label} className={cn("p-3 text-center border-red-500/25 bg-red-500/[0.08]", cardSurface)}>
                      <p className="text-[10px] text-white/45 mb-1">{item.label}</p>
                      <p className="text-sm font-bold font-mono text-red-400">~{formatCurrency(item.value)}</p>
                    </div>
                  ))}
                </div>
              );
            })()}
            <div className="grid grid-cols-2 gap-3">
              <div className={cn("p-4 border-red-500/25 bg-red-500/[0.08]", cardSurface)}>
                <p className="text-xs text-white/45 mb-1">Потери</p>
                <p className="text-xl font-bold font-mono text-red-400">~{formatCurrency(data.financial.total_estimated_loss)}</p>
              </div>
              <div className={cn("p-4 border-[#00D084]/25 bg-[#00D084]/[0.08]", cardSurface)}>
                <p className="text-xs text-white/45 mb-1">Экономия (год)</p>
                <p className="text-xl font-bold font-mono text-[#00D084]">
                  ~{formatCurrency(annualizeAutomationSaving(data.financial.automation_saving_base, data.financial.months_in_period))}
                </p>
              </div>
              <div className={cn("p-4 border-red-500/25 bg-red-500/[0.08]", cardSurface)}>
                <p className="text-xs text-white/45 mb-1">Бездействие (год)</p>
                <p className="text-xl font-bold font-mono text-red-400">~{formatCurrency(data.financial.cost_of_inaction_year)}</p>
              </div>
            </div>
            {sectionNoteBlock("financial")}
          </div>
        ) : (
          <div className={cn("py-4")}>
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>Финансовый эффект</h2>
            <div className={cn("p-4", cardSurface)}>
              <p className={cn(mutedText, "mb-3")}>Укажите показатели вручную:</p>
              {isEditing ? (
                <Textarea value={draft.financialNotes} onChange={(e) => patchDraft({ financialNotes: e.target.value })} placeholder="Финансовые показатели..." className="min-h-[100px] bg-white/5 border-white/15 text-white" />
              ) : (
                <p className={cn(mutedText, "whitespace-pre-wrap")}>{draft.financialNotes || "—"}</p>
              )}
            </div>
            {sectionNoteBlock("financial")}
          </div>
        );
      case "roadmap":
        return (
          <div className="py-4">
            <h2 className={cn(sectionTitle, "flex items-center gap-2")} style={{ borderColor: BRAND_HEX.accent }}>
              <Map className="h-5 w-5 text-primary" />
              Дорожная карта автоматизации
            </h2>
            <div className="space-y-4">
              {data.roadmap.map((step) => (
                <div key={step.phase} className={cn("flex gap-3 p-3", cardSurface)}>
                  <div className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.5)]">
                    {step.phase}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-white/90">
                      {step.title}{" "}
                      <span className="text-white/40 font-normal text-xs">{step.duration}</span>
                    </p>
                    <ul className="text-xs text-white/55 mt-1 list-disc pl-4 space-y-0.5">
                      {step.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
            {sectionNoteBlock("roadmap")}
          </div>
        );
      case "automation-map":
        return (
          <div className="py-2">
            <h2 className={cn(sectionTitle, "flex items-center gap-2 mb-4")} style={{ borderColor: BRAND_HEX.accent }}>
              <Map className="h-5 w-5 text-primary" />
              Карта автоматизации
            </h2>
            <p className={cn(mutedText, "text-xs mb-4")}>
              Поэтапный путь от диагностики до измеримого результата — на основе данных вашего аудита
            </p>
            <AutomationMapSlide steps={data.automationMap} />
            {sectionNoteBlock("automation-map")}
          </div>
        );
      case "actions":
        return (
          <div className="py-4">
            <h2 className={sectionTitle} style={{ borderColor: BRAND_HEX.accent }}>
              Приоритетные действия
            </h2>
            <div className="space-y-3">
              {(data.aiSummary?.priority_actions ?? []).map((a) => (
                <div key={a.title} className={cn("pb-3 px-3 pt-2", cardSurface)}>
                  <span
                    className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full mr-2",
                      a.priority === "p1" && "bg-red-500/20 text-red-400",
                      a.priority === "p2" && "bg-yellow-500/20 text-yellow-400",
                      a.priority === "p3" && "bg-white/10 text-white/60"
                    )}
                  >
                    {a.priority.toUpperCase()}
                  </span>
                  <span className="font-semibold text-sm text-white/90">{a.title}</span>
                  <p className="text-xs text-white/50 mt-1">{a.rationale}</p>
                </div>
              ))}
            </div>
            {(isEditing || draft.additionalActions) && (
              <div className={cn("mt-4 p-4", cardSurface)}>
                <p className="text-[10px] uppercase tracking-wider text-white/40 mb-2">Дополнительные действия</p>
                {isEditing ? (
                  <Textarea
                    value={draft.additionalActions}
                    onChange={(e) => patchDraft({ additionalActions: e.target.value })}
                    placeholder="Добавьте свои пункты..."
                    className="min-h-[88px] bg-white/5 border-white/15 text-white"
                  />
                ) : (
                  <p className={cn(mutedText, "whitespace-pre-wrap")}>{draft.additionalActions}</p>
                )}
              </div>
            )}
            {sectionNoteBlock("actions")}
          </div>
        );
      case "client-summary": {
        const cs = data.clientSummary;
        return (
          <div className="py-4">
            <h2 className={cn(sectionTitle, "flex items-center gap-2")} style={{ borderColor: BRAND_HEX.accent }}>
              <Sparkles className="h-5 w-5 text-primary" />
              Резюме для клиента
            </h2>
            <p className="text-base font-semibold text-white/95 mb-4 leading-snug">{cs.headline}</p>
            <div className={cn("p-4 mb-5", cardSurface)}>
              <p className={cn(mutedText, "leading-relaxed whitespace-pre-line")}>
                {draft.executiveSummary || cs.overview}
              </p>
            </div>
            <p className="text-[10px] uppercase tracking-wider text-white/40 mb-3">Что делать для улучшения бизнеса</p>
            <div className="space-y-2 mb-5">
              {cs.steps.map((s, i) => (
                <div key={s.title} className={cn("flex gap-3 p-3", cardSurface)}>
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
            <div className={cn("p-4 mb-4", cardSurface)}>
              <p className="text-[10px] uppercase tracking-wider text-white/40 mb-2">⚡ Быстрые победы</p>
              <ul className="space-y-1">
                {cs.quickWins.map((w) => (
                  <li key={w} className="text-xs text-white/60 flex gap-2">
                    <span>💡</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={cn("p-4 mb-4 border-emerald-500/20 bg-emerald-500/[0.06]", cardSurface)}>
              <p className="text-[10px] uppercase tracking-wider text-emerald-400/80 mb-1">📈 Ожидаемый результат</p>
              <p className="text-sm text-white/75">{cs.expectedOutcome}</p>
            </div>
            <div
              className="p-4 rounded-lg border border-primary/30 bg-primary/10 text-center"
              style={{ boxShadow: "0 0 24px rgba(139,92,246,0.15)" }}
            >
              <p className="text-sm text-white/85 leading-relaxed">{cs.callToAction}</p>
            </div>
            {sectionNoteBlock("client-summary")}
            <FinalAuditReportBlock data={data} embedded />
          </div>
        );
      }
      case "final-report":
        return (
          <div className="py-4">
            <FinalAuditReportBlock data={data} />
            {sectionNoteBlock("final-report")}
          </div>
        );
      default:
        return null;
    }
  };

  if (!page) return null;

  return (
    <div className="min-h-screen bg-[#030308] text-foreground flex flex-col">
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-white/5 z-50">
        <div
          className="h-full bg-primary transition-all duration-200 shadow-[0_0_8px_rgba(139,92,246,0.8)]"
          style={{ width: `${((pageIndex + 1) / REPORT_VIEWER_PAGES.length) * 100}%` }}
        />
      </div>

      <header className="flex items-center justify-between gap-2 px-4 sm:px-6 py-4 border-b border-white/10 z-40 bg-[#030308]/80 backdrop-blur-md flex-wrap sm:flex-nowrap">
        <button
          type="button"
          onClick={() => router.push(`/audits/${auditId}/results`)}
          className="h-9 w-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center"
        >
          <X className="h-4 w-4 text-white/60" />
        </button>
        <div className="text-center min-w-0 flex-1 px-2">
          <p className="text-xs text-white/40">PDF-отчёт · {pageIndex + 1} / {REPORT_VIEWER_PAGES.length}</p>
          <p className="text-sm font-medium text-white/90 truncate">{page.title}</p>
          {isEditing && (
            <p className="text-[10px] text-primary/90 mt-0.5">Режим заполнения — правки сохраняются в браузере</p>
          )}
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end max-w-[min(100%,420px)]">
          {savedHint && <span className="text-[10px] text-emerald-400 hidden sm:inline">{savedHint}</span>}
          <Button
            size="sm"
            variant={isEditing ? "default" : "outline"}
            onClick={() => setIsEditing((v) => !v)}
            className="gap-1 border-white/15 bg-white/5 hover:bg-white/10"
          >
            <Pencil className="h-4 w-4" />
            <span className="hidden sm:inline">{isEditing ? "Готово" : "Редактировать"}</span>
          </Button>
          <Button size="sm" variant="outline" onClick={saveDraft} className="gap-1 border-white/15 bg-white/5 hover:bg-white/10">
            <Save className="h-4 w-4" />
            <span className="hidden sm:inline">Сохранить</span>
          </Button>
          <Button size="sm" variant="outline" onClick={() => openPrintableReport(true)} className="gap-1 border-white/15 bg-white/5 hover:bg-white/10">
            <ExternalLink className="h-4 w-4" />
            <span className="hidden md:inline">Печать</span>
          </Button>
          <Button size="sm" onClick={exportPdf} disabled={pdfLoading} className="gap-1">
            {pdfLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
            <span className="hidden sm:inline">Скачать PDF</span>
          </Button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <aside className="report-chrome lg:w-52 border-b lg:border-b-0 lg:border-r border-white/10 p-3 overflow-x-auto lg:overflow-y-auto shrink-0">
          <p className="text-[10px] uppercase tracking-wider text-white/30 mb-2 px-1 hidden lg:block">Разделы</p>
          <div className="flex lg:flex-col gap-1">
            {REPORT_VIEWER_PAGES.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPageIndex(i)}
                className={cn(
                  "text-left text-xs px-3 py-2 rounded-lg whitespace-nowrap lg:whitespace-normal transition-colors",
                  i === pageIndex
                    ? "bg-primary/25 text-primary border border-primary/40 shadow-[0_0_12px_rgba(139,92,246,0.2)]"
                    : "text-white/50 hover:bg-white/5 border border-transparent"
                )}
              >
                {i + 1}. {p.title}
              </button>
            ))}
          </div>
          {page.referenceImage && (
            <button
              type="button"
              onClick={() => setShowReference((v) => !v)}
              className="mt-3 w-full text-[10px] text-white/40 hover:text-primary hidden lg:block"
            >
              {showReference ? "Скрыть макет" : "Показать макет"}
            </button>
          )}
        </aside>

        <main className="flex-1 p-4 sm:p-8 flex items-center justify-center min-h-0 overflow-auto">
          <div
            className={cn(
              "w-full rounded-xl shadow-[0_0_40px_rgba(88,28,135,0.25),0_0_80px_rgba(30,58,138,0.15)] overflow-hidden border border-white/10 relative",
              page.id === "automation-map" ? "max-w-6xl" : "max-w-3xl",
              REPORT_SLIDE_GRADIENT,
              "text-white"
            )}
          >
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(139,92,246,0.15),transparent_50%),radial-gradient(ellipse_at_70%_80%,rgba(59,130,246,0.12),transparent_50%)] pointer-events-none" />
            <div className="p-6 sm:p-10 min-h-[440px] relative">
              {renderPage(page.id)}
              {showReference && page.referenceImage && (
                <div className="absolute inset-0 bg-black/90 p-4 flex items-center justify-center z-10">
                  <Image
                    src={page.referenceImage}
                    alt="Макет"
                    width={800}
                    height={600}
                    className="max-h-full w-auto object-contain opacity-90"
                  />
                </div>
              )}
            </div>
            <footer className="relative text-center text-[10px] text-white/35 border-t border-white/10 py-3">
              Подготовлено AI Delivery · ai-delivery.shop · Конфиденциально
            </footer>
          </div>
        </main>
      </div>

      <div className="report-chrome flex items-center justify-center gap-4 py-4 border-t border-white/10">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={pageIndex === 0}
          className="h-9 w-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center disabled:opacity-20"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-1.5 max-w-[50vw] overflow-x-auto">
          {REPORT_VIEWER_PAGES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPageIndex(i)}
              className={cn(
                "h-1.5 rounded-full transition-all shrink-0",
                i === pageIndex ? "w-8 bg-primary shadow-[0_0_6px_rgba(139,92,246,0.8)]" : "w-1.5 bg-white/15"
              )}
              aria-label={`Слайд ${i + 1}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={pageIndex === REPORT_VIEWER_PAGES.length - 1}
          className="h-9 w-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center disabled:opacity-20"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
