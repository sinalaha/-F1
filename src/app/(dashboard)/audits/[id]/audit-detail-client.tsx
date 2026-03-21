"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn, getScoreColor, getScoreLabel } from "@/lib/utils";
import { Play, BarChart3, FileText, Presentation, ArrowLeft, Calculator } from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

export default function AuditDetailPage() {
  const params = useParams();
  const [audit, setAudit] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/audits/${params.id}`)
      .then((r) => r.json())
      .then(setAudit)
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-primary animate-save-pulse" />
          <span className="text-sm text-muted-foreground">Загрузка...</span>
        </div>
      </div>
    );
  }

  if (!audit) {
    return <div className="text-center py-20 text-muted-foreground">Аудит не найден</div>;
  }

  const globalScore = audit.blocks?.length > 0
    ? Math.round(audit.blocks.reduce((s: number, b: any) => s + (b.score || 0), 0) / audit.blocks.length)
    : null;

  return (
    <div>
      <Link href="/audits" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6">
        <ArrowLeft className="h-4 w-4" />
        Назад к аудитам
      </Link>

      <div className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">{audit.client?.companyName}</h1>
          <p className="text-muted-foreground mt-1">
            {audit.client?.contactName && `${audit.client.contactName} · `}
            Создан {format(new Date(audit.createdAt), "d MMMM yyyy", { locale: ru })}
          </p>
        </div>
        <Badge variant={audit.status === "completed" ? "success" : audit.status === "in_progress" ? "warning" : "outline"}>
          {audit.status === "draft" ? "Черновик" : audit.status === "in_progress" ? "В процессе" : audit.status === "completed" ? "Завершён" : "Архив"}
        </Badge>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-sm text-muted-foreground mb-2">Прогресс</div>
            <div className="text-3xl font-bold font-mono mb-3">{Math.round(audit.progress)}%</div>
            <Progress value={audit.progress} />
          </CardContent>
        </Card>

        {globalScore !== null && (
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-sm text-muted-foreground mb-2">Общий балл</div>
              <div className={cn("text-3xl font-bold font-mono", getScoreColor(globalScore))}>{globalScore}</div>
              <div className="text-xs text-muted-foreground mt-1">{getScoreLabel(globalScore)}</div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-sm text-muted-foreground mb-2">Находки</div>
            <div className="text-3xl font-bold font-mono">{audit.findings?.length || 0}</div>
            <div className="text-xs text-muted-foreground mt-1">выявлено</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 mb-8">
        {[
          { href: `/audits/${audit.id}/run`, icon: Play, title: "Продолжить аудит", desc: "Заполнение вопросов и калькулятор" },
          { href: `/audits/${audit.id}/calculator`, icon: Calculator, title: "Финансовая модель", desc: "Расчёт потерь, ROI и окупаемости" },
          { href: `/audits/${audit.id}/results`, icon: BarChart3, title: "Результаты", desc: "Оценки, находки, AI-анализ" },
          { href: `/audits/${audit.id}/presentation`, icon: Presentation, title: "Презентация", desc: "Режим для демонстрации клиенту" },
        ].map((item) => (
          <Link key={item.href} href={item.href}>
            <Card className="hover:border-primary/25 hover:shadow-panel-hover transition-all duration-200 cursor-pointer h-full">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="h-11 w-11 rounded-lg bg-primary/8 border border-primary/15 flex items-center justify-center flex-shrink-0">
                  <item.icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{item.title}</h3>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}

        <Card className="h-full">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-11 w-11 rounded-lg bg-primary/8 border border-primary/15 flex items-center justify-center flex-shrink-0">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-sm">PDF-отчёты</h3>
              <p className="text-xs text-muted-foreground">
                {audit.reports?.length > 0 ? `${audit.reports.length} отчёт(ов)` : "Нет отчётов"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {audit.blocks && audit.blocks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Блоки аудита</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-0">
              {audit.blocks.map((block: any) => (
                <div key={block.id} className="flex items-center justify-between py-3 border-b border-[hsl(var(--color-border)/0.2)] last:border-0">
                  <span className="text-sm">{block.blockTemplate?.title}</span>
                  {block.score !== null && (
                    <div className="flex items-center gap-3">
                      <Progress value={block.score} className="h-1 w-20" indicatorClassName={cn(
                        block.score < 40 ? "bg-status-red" : block.score < 60 ? "bg-status-yellow" : block.score < 80 ? "bg-chart-medium" : "bg-status-green"
                      )} />
                      <span className={cn("font-semibold font-mono text-sm", getScoreColor(block.score))}>{block.score}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
