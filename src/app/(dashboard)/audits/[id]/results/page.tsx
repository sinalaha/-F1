"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency, getScoreColor, getScoreLabel } from "@/lib/utils";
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

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.id as string;

  const [audit, setAudit] = useState<any>(null);
  const [aiResult, setAiResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);

  const loadData = useCallback(async () => {
    const res = await fetch(`/api/audits/${auditId}`);
    const data = await res.json();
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
    try {
      await fetch(`/api/audits/${auditId}/score`, { method: "POST" });
      await fetch(`/api/audits/${auditId}/findings`, { method: "POST" });
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auditId, type: "global_summary" }),
      });
      const data = await res.json();
      if (data.output) setAiResult(data.output);
      await loadData();
    } catch {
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
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!audit) return <div className="text-center py-20 text-muted-foreground">Аудит не найден</div>;

  const blocks = audit.blocks || [];
  const globalScore = blocks.length > 0
    ? Math.round(blocks.reduce((s: number, b: any) => s + (b.score || 0), 0) / blocks.length)
    : 0;
  const findings = audit.findings || [];
  const p1 = findings.filter((f: any) => f.priority === "p1");
  const p2 = findings.filter((f: any) => f.priority === "p2");
  const p3 = findings.filter((f: any) => f.priority === "p3");

  const radarData = blocks.map((b: any) => ({
    subject: b.blockTemplate.title.split(" ").slice(0, 2).join(" "),
    score: b.score || 0,
    fullMark: 100,
  }));

  const barData = blocks.map((b: any) => ({
    name: b.blockTemplate.title,
    score: b.score || 0,
    fill: b.score < 40 ? "#FF4444" : b.score < 60 ? "#FFB800" : b.score < 80 ? "#FF8C00" : "#00D084",
  }));

  function getScoreGradient(score: number) {
    if (score < 40) return "from-red-500/20 to-red-500/5";
    if (score < 60) return "from-yellow-500/20 to-yellow-500/5";
    if (score < 80) return "from-orange-500/20 to-orange-500/5";
    return "from-green-500/20 to-green-500/5";
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}`)} className="mb-2">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Назад
          </Button>
          <h1 className="font-display text-3xl font-bold">Результаты аудита</h1>
          <p className="text-muted-foreground">{audit.client?.companyName}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.push(`/audits/${auditId}/presentation`)}>
            <Presentation className="h-4 w-4 mr-1" />
            Презентация
          </Button>
          <Button variant="outline" size="sm" onClick={generatePdf} disabled={pdfLoading}>
            {pdfLoading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <FileText className="h-4 w-4 mr-1" />}
            {pdfLoading ? "Генерация..." : "PDF-отчёт"}
          </Button>
        </div>
      </div>

      {/* Global Score */}
      <Card className={cn("mb-8 bg-gradient-to-br", getScoreGradient(globalScore))}>
        <CardContent className="p-8 text-center">
          <div className="text-sm text-muted-foreground mb-2">Общий балл эффективности</div>
          <div className={cn("text-6xl font-bold font-display mb-2", getScoreColor(globalScore))}>
            {globalScore}
          </div>
          <div className="text-lg text-muted-foreground">{getScoreLabel(globalScore)}</div>
        </CardContent>
      </Card>

      {/* Block Scores */}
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
                <Radar name="Score" dataKey="score" stroke="#00D4FF" fill="#00D4FF" fillOpacity={0.2} strokeWidth={2} />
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
                  contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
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

      {/* Findings */}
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
              <h3 className="text-sm font-semibold text-chart-critical mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                Критические (P1)
              </h3>
              <div className="space-y-3">
                {p1.map((f: any) => (
                  <div key={f.id} className="rounded-lg border border-chart-critical/20 bg-chart-critical/5 p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-sm">{f.title}</h4>
                      {f.impactMoney && (
                        <Badge variant="critical">{formatCurrency(f.impactMoney)}</Badge>
                      )}
                    </div>
                    {f.description && <p className="text-sm text-muted-foreground mb-2">{f.description}</p>}
                    {f.recommendedActions?.length > 0 && (
                      <ul className="text-xs text-muted-foreground space-y-1 mt-2">
                        {f.recommendedActions.map((a: string, i: number) => (
                          <li key={i} className="flex items-start gap-1.5">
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
              <h3 className="text-sm font-semibold text-chart-low mb-3 flex items-center gap-2">
                <Zap className="h-4 w-4" />
                Важные (P2)
              </h3>
              <div className="space-y-3">
                {p2.map((f: any) => (
                  <div key={f.id} className="rounded-lg border border-chart-low/20 bg-chart-low/5 p-4">
                    <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                    {f.description && <p className="text-sm text-muted-foreground">{f.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {p3.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-chart-high mb-3 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Рекомендации (P3)
              </h3>
              <div className="space-y-3">
                {p3.map((f: any) => (
                  <div key={f.id} className="rounded-lg border border-border/60 p-4">
                    <h4 className="font-semibold text-sm mb-1">{f.title}</h4>
                    {f.description && <p className="text-sm text-muted-foreground">{f.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {findings.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              Нет находок. Завершите аудит для автоматической генерации.
            </p>
          )}
        </CardContent>
      </Card>

      {/* AI Summary */}
      <Card className="mb-8">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            AI-резюме
          </CardTitle>
          <Button variant="outline" size="sm" onClick={generateAi} disabled={aiLoading}>
            {aiLoading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
            {aiLoading ? "Генерация..." : aiResult ? "Перегенерировать" : "Сгенерировать"}
          </Button>
        </CardHeader>
        <CardContent>
          {aiResult ? (
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-semibold mb-2">Общее заключение</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                  {aiResult.global_summary}
                </p>
              </div>

              {aiResult.top_problems?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Ключевые проблемы</h4>
                  <ul className="space-y-1">
                    {aiResult.top_problems.map((p: string, i: number) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <TrendingDown className="h-4 w-4 text-chart-critical mt-0.5 flex-shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {aiResult.automation_points?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Точки автоматизации</h4>
                  <ul className="space-y-1">
                    {aiResult.automation_points.map((p: string, i: number) => (
                      <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                        <TrendingUp className="h-4 w-4 text-chart-high mt-0.5 flex-shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {aiResult.priority_actions?.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-2">Приоритетные действия</h4>
                  <div className="space-y-2">
                    {aiResult.priority_actions.map((a: any, i: number) => (
                      <div key={i} className="rounded-lg border border-border/60 p-3">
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

              {aiResult.sales_transition && (
                <div className="rounded-lg bg-primary/10 border border-primary/20 p-6 text-center">
                  <p className="text-sm leading-relaxed">{aiResult.sales_transition}</p>
                  <Button className="mt-4" size="lg">
                    Записаться на стратегическую сессию
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Zap className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">Нажмите &ldquo;Сгенерировать&rdquo; для создания AI-резюме</p>
              <p className="text-xs mt-1">Использует данные аудита для генерации экспертного заключения</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* PDF Reports */}
      {audit.reports?.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-lg">PDF-отчёты</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {audit.reports.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <span className="text-sm font-medium">Версия {r.version}</span>
                      <span className="text-xs text-muted-foreground ml-2">
                        {new Date(r.createdAt).toLocaleString("ru-RU")}
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs">{r.filename}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
