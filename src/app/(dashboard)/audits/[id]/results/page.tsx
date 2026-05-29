"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn, formatCurrency, getScoreColor, getScoreLabel } from "@/lib/utils";
import { BRAND_HEX } from "@/constants/brand";
import {
  ArrowLeft,
  RefreshCw,
  FileText,
  Presentation,
  Loader2,
  TrendingDown,
  TrendingUp,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Target,
  ArrowRight,
  ExternalLink,
  Calculator,
} from "lucide-react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { motion } from "framer-motion";

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
};

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.id as string;

  const [audit, setAudit] = useState<any>(null);
  const [aiResult, setAiResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await fetch(`/api/audits/${auditId}`);
    let data = await res.json();

    const hasAnswers = Array.isArray(data?.answers) && data.answers.length > 0;

    if (hasAnswers && Array.isArray(data?.blocks) && data.blocks.some((b: any) => b.score == null)) {
      const scoreRes = await fetch(`/api/audits/${auditId}/score`, { method: "POST" });
      if (scoreRes.ok) {
        const res2 = await fetch(`/api/audits/${auditId}`);
        data = await res2.json();
      }
    }

    if (hasAnswers && !data.findings?.length) {
      const findingsRes = await fetch(`/api/audits/${auditId}/findings`, { method: "POST" });
      if (findingsRes.ok) {
        const res3 = await fetch(`/api/audits/${auditId}`);
        data = await res3.json();
      }
    }

    setAudit(data);

    const latestAi = data.aiOutputs?.find((o: any) => o.type === "global_summary" && o.status === "completed");
    if (latestAi?.output) setAiResult(latestAi.output);
    setLoading(false);
  }, [auditId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const generateAi = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const scoreRes = await fetch(`/api/audits/${auditId}/score`, { method: "POST" });
      if (!scoreRes.ok) {
        const t = await scoreRes.text();
        throw new Error(t || "Не удалось пересчитать оценки по блокам");
      }
      const findingsRes = await fetch(`/api/audits/${auditId}/findings`, { method: "POST" });
      if (!findingsRes.ok) {
        const t = await findingsRes.text();
        throw new Error(t || "Не удалось собрать выводы (findings)");
      }
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auditId, type: "global_summary" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : `Ошибка AI (HTTP ${res.status})`);
      }
      if (data.output) setAiResult(data.output);
      await loadData();
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Не удалось сгенерировать AI-анализ");
    } finally {
      setAiLoading(false);
    }
  };

  const generatePdf = async () => {
    setPdfLoading(true);
    try {
      const res = await fetch("/api/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auditId }),
      });
      const data = await res.json();
      if (data.html) {
        const blob = new Blob([data.html], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
      }
      await loadData();
    } catch {
    } finally {
      setPdfLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Загрузка результатов...</span>
        </div>
      </div>
    );
  }

  if (!audit) return <div className="text-center py-20 text-muted-foreground">Аудит не найден</div>;

  const blocks = audit.blocks || [];
  const scoredBlocks = blocks.filter((b: any) => b.score != null);
  const globalScore =
    scoredBlocks.length > 0
      ? Math.round(scoredBlocks.reduce((s: number, b: any) => s + b.score, 0) / scoredBlocks.length)
      : 0;
  const findings = audit.findings || [];
  const p1 = findings.filter((f: any) => f.priority === "p1");
  const p2 = findings.filter((f: any) => f.priority === "p2");
  const p3 = findings.filter((f: any) => f.priority === "p3");

  const radarData = blocks
    .filter((b: any) => b.score != null)
    .map((b: any) => ({
    subject: b.blockTemplate.title.split(" ").slice(0, 2).join(" "),
    score: b.score,
    fullMark: 100,
  }));

  const barData = blocks
    .filter((b: any) => b.score != null)
    .map((b: any) => ({
    name: b.blockTemplate.title,
    score: b.score,
    fill: b.score < 40 ? "#FF4444" : b.score < 60 ? "#FFB800" : b.score < 80 ? "#FF8C00" : "#00D084",
  }));

  function getScoreGradientBorder(score: number) {
    if (score < 40) return "border-status-red/30";
    if (score < 60) return "border-status-yellow/30";
    if (score < 80) return "border-chart-medium/30";
    return "border-status-green/30";
  }

  return (
    <div className="max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}`)} className="mb-2 gap-1">
            <ArrowLeft className="h-4 w-4" />
            Назад
          </Button>
          <h1 className="text-3xl font-bold">Результаты аудита</h1>
          <p className="text-muted-foreground mt-1">{audit.client?.companyName}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.push(`/audits/${auditId}/calculator`)} className="gap-1 hidden sm:inline-flex">
            <Calculator className="h-4 w-4" />
            Модель
          </Button>
          <Button variant="outline" size="sm" onClick={() => router.push(`/audits/${auditId}/presentation`)} className="gap-1 hidden sm:inline-flex">
            <Presentation className="h-4 w-4" />
            Презентация
          </Button>
        </div>
      </div>

      {/* Section 1 — Hero Score */}
      <motion.div {...fadeUp}>
        <Card className={cn("mb-8", getScoreGradientBorder(globalScore))}>
          <CardContent className="p-8 sm:p-12">
            <div className="flex flex-col sm:flex-row items-center gap-8">
              <div className="relative">
                <svg viewBox="0 0 120 120" className="w-32 h-32 sm:w-40 sm:h-40">
                  <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(var(--border))" strokeWidth="6" />
                  <circle
                    cx="60" cy="60" r="54" fill="none"
                    stroke={globalScore < 40 ? "#FF4444" : globalScore < 60 ? "#FFB800" : globalScore < 80 ? "#FF8C00" : "#00D084"}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${(globalScore / 100) * 339.3} 339.3`}
                    transform="rotate(-90 60 60)"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={cn("text-4xl sm:text-5xl font-bold font-mono", getScoreColor(globalScore))}>
                    {globalScore}
                  </span>
                  <span className="text-xs text-muted-foreground">из 100</span>
                </div>
              </div>
              <div className="text-center sm:text-left">
                <div className={cn("text-xl font-semibold mb-2", getScoreColor(globalScore))}>
                  {getScoreLabel(globalScore)}
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <div>{audit.client?.companyName}</div>
                  <div>{new Date(audit.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })}</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Section 2 — Block Scores */}
      <motion.div {...fadeUp} transition={{ delay: 0.1 }}>
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Радар компетенций</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                  <Radar name="Score" dataKey="score" stroke={BRAND_HEX.accent} fill={BRAND_HEX.accent} fillOpacity={0.15} strokeWidth={2} />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Оценки по блокам</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={barData} layout="vertical" margin={{ left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", color: "hsl(var(--foreground))" }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {barData.map((entry: any, index: number) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      {/* Section 2b — Block grid */}
      <motion.div {...fadeUp} transition={{ delay: 0.15 }}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
          {blocks.map((b: any) => (
            <div
              key={b.id}
              className={cn(
                "rounded-lg border p-4 transition-all hover:border-glow",
                b.score < 40 ? "border-status-red/20" : b.score < 60 ? "border-status-yellow/20" : b.score < 80 ? "border-[hsl(var(--color-border)/0.4)]" : "border-status-green/20"
              )}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium truncate">{b.blockTemplate.title}</span>
                <span className={cn("text-lg font-bold font-mono", getScoreColor(b.score || 0))}>
                  {b.score || 0}
                </span>
              </div>
              <Progress
                value={b.score || 0}
                className="h-1"
                indicatorClassName={cn(
                  b.score < 40 ? "bg-status-red" : b.score < 60 ? "bg-status-yellow" : b.score < 80 ? "bg-chart-medium" : "bg-status-green"
                )}
              />
            </div>
          ))}
        </div>
      </motion.div>

      {/* Section 3 — Findings */}
      <motion.div {...fadeUp} transition={{ delay: 0.2 }}>
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              Ключевые находки ({findings.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {p1.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-status-red mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Критические (P1)
                </h3>
                <div className="space-y-3">
                  {p1.map((f: any) => (
                    <div key={f.id} className="rounded-lg border-l-2 border-status-red bg-status-red/5 border border-status-red/15 p-4 hover:border-glow transition-all">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold text-sm">{f.title}</h4>
                        {f.impactMoney && (
                          <Badge variant="critical" className="font-mono text-[11px]">
                            ~{formatCurrency(f.impactMoney)}
                          </Badge>
                        )}
                      </div>
                      {f.description && <p className="text-sm text-muted-foreground mb-2 leading-relaxed">{f.description}</p>}
                      {f.recommendedActions?.length > 0 && (
                        <ul className="text-xs text-muted-foreground space-y-1.5 mt-2">
                          {f.recommendedActions.map((a: string, i: number) => (
                            <li key={i} className="flex items-start gap-2">
                              <ArrowRight className="h-3 w-3 mt-0.5 text-primary flex-shrink-0" />
                              {a}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {p2.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-status-yellow mb-3 flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  Важные (P2)
                </h3>
                <div className="space-y-3">
                  {p2.map((f: any) => (
                    <div key={f.id} className="rounded-lg border-l-2 border-status-yellow bg-status-yellow/5 border border-status-yellow/15 p-4">
                      <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                      {f.description && <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {p3.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-status-green mb-3 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Рекомендации (P3)
                </h3>
                <div className="space-y-3">
                  {p3.map((f: any) => (
                    <div key={f.id} className="rounded-lg border border-[hsl(var(--color-border)/0.3)] p-4">
                      <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                      {f.description && <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {findings.length === 0 && (
              <div className="text-center py-12">
                <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                  <Target className="h-6 w-6 text-primary/50" />
                </div>
                <p className="text-sm text-muted-foreground">Выводы появятся после прохождения всех блоков</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Завершите аудит для автоматической генерации</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Section 5 — AI Summary */}
      <motion.div {...fadeUp} transition={{ delay: 0.25 }}>
        <Card className="mb-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              AI-анализ
            </CardTitle>
            <Button variant="outline" size="sm" onClick={generateAi} disabled={aiLoading} className="gap-1">
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              {aiLoading ? "Генерация..." : aiResult ? "Перегенерировать" : "Сгенерировать анализ"}
            </Button>
          </CardHeader>
          <CardContent>
            {aiError ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 text-destructive px-4 py-3 text-sm mb-4">
                {aiError}
                <span className="block text-xs text-muted-foreground mt-2">
                  Если нужен текст от локальной модели: установите <code className="text-xs bg-muted px-1 rounded">Ollama</code>, выполните{" "}
                  <code className="text-xs bg-muted px-1 rounded">ollama pull &lt;модель&gt;</code> и проверьте{" "}
                  <code className="text-xs bg-muted px-1 rounded">OLLAMA_MODEL</code> в .env — имя должно совпасть со списком <code className="text-xs bg-muted px-1 rounded">ollama list</code>.
                </span>
              </div>
            ) : null}
            {aiResult ? (
              <div className="space-y-6">
                <div>
                  <h4 className="text-sm font-semibold mb-2">Общее резюме</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                    {aiResult.global_summary}
                  </p>
                </div>

                {aiResult.top_problems?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Ключевые проблемы</h4>
                    <ul className="space-y-2">
                      {aiResult.top_problems.map((p: string, i: number) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                          <TrendingDown className="h-4 w-4 text-status-red mt-0.5 flex-shrink-0" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiResult.automation_points?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Точки автоматизации</h4>
                    <ul className="space-y-2">
                      {aiResult.automation_points.map((p: string, i: number) => (
                        <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                          <TrendingUp className="h-4 w-4 text-status-green mt-0.5 flex-shrink-0" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiResult.priority_actions?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold mb-3">Приоритетные действия</h4>
                    <div className="space-y-2">
                      {aiResult.priority_actions.map((a: any, i: number) => (
                        <div key={i} className="rounded-lg border border-[hsl(var(--color-border)/0.3)] p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={a.priority === "p1" ? "critical" : a.priority === "p2" ? "warning" : "success"} className="text-[10px]">
                              {a.priority.toUpperCase()}
                            </Badge>
                            <span className="font-medium text-sm">{a.title}</span>
                          </div>
                          <p className="text-xs text-muted-foreground ml-12">{a.rationale}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-[11px] text-muted-foreground/50 text-right">
                  Сгенерировано AI Delivery Audit Engine
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="h-16 w-16 rounded-xl bg-primary/8 border border-primary/15 flex items-center justify-center mx-auto mb-4">
                  <Zap className="h-8 w-8 text-primary/40" />
                </div>
                <p className="text-sm text-muted-foreground mb-1">AI-анализ ещё не сгенерирован</p>
                <p className="text-xs text-muted-foreground/70 mb-4">Использует данные аудита для создания экспертного заключения</p>
                <Button variant="outline" size="sm" onClick={generateAi} disabled={aiLoading} className="gap-1">
                  <Zap className="h-4 w-4" />
                  Сгенерировать анализ
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Section 6 — CTA */}
      <motion.div {...fadeUp} transition={{ delay: 0.3 }}>
        <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-brand-panel to-brand-elevated p-8 sm:p-12 text-center mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3">Готовы устранить потери?</h2>
          <p className="text-muted-foreground max-w-lg mx-auto mb-8 leading-relaxed">
            {aiResult?.sales_transition || "Мы выявили точки потерь и показали потенциал автоматизации. Следующий шаг — обсудить план внедрения."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href="https://ai-delivery.shop/#contact"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/85 transition-all btn-press shadow-sm"
            >
              Обсудить внедрение
              <ExternalLink className="h-4 w-4" />
            </a>
            <Button variant="outline" size="lg" onClick={generatePdf} disabled={pdfLoading} className="gap-1">
              <FileText className="h-4 w-4" />
              Скачать PDF
            </Button>
          </div>
        </div>
      </motion.div>

      {/* PDF Reports list */}
      {audit.reports?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">PDF-отчёты</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {audit.reports.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b border-[hsl(var(--color-border)/0.2)] last:border-0">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <span className="text-sm font-medium">Версия {r.version}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {new Date(r.createdAt).toLocaleString("ru-RU")}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs font-mono">{r.filename}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
