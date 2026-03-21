"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getScoreColor, getScoreLabel } from "@/lib/utils";
import { Play, BarChart3, FileText, Presentation, ArrowLeft } from "lucide-react";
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
        <div className="animate-pulse text-muted-foreground">Загрузка...</div>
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
      <Link href="/audits" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" />
        Назад к аудитам
      </Link>

      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">{audit.client?.companyName}</h1>
          <p className="text-muted-foreground mt-1">
            {audit.client?.contactName && `${audit.client.contactName} | `}
            Создан {format(new Date(audit.createdAt), "d MMMM yyyy", { locale: ru })}
          </p>
        </div>
        <Badge variant={audit.status === "completed" ? "success" : audit.status === "in_progress" ? "warning" : "outline"}>
          {audit.status === "draft" ? "Черновик" : audit.status === "in_progress" ? "В процессе" : audit.status === "completed" ? "Завершён" : "Архив"}
        </Badge>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-sm text-muted-foreground mb-2">Прогресс</div>
            <div className="text-3xl font-bold font-display mb-2">{Math.round(audit.progress)}%</div>
            <Progress value={audit.progress} />
          </CardContent>
        </Card>

        {globalScore !== null && (
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-sm text-muted-foreground mb-2">Общий балл</div>
              <div className={`text-3xl font-bold font-display ${getScoreColor(globalScore)}`}>{globalScore}</div>
              <div className="text-xs text-muted-foreground mt-1">{getScoreLabel(globalScore)}</div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-sm text-muted-foreground mb-2">Находки</div>
            <div className="text-3xl font-bold font-display">{audit.findings?.length || 0}</div>
            <div className="text-xs text-muted-foreground mt-1">выявлено</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-8">
        <Link href={`/audits/${audit.id}/run`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Play className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Продолжить аудит</h3>
                <p className="text-sm text-muted-foreground">Заполнение вопросов и калькулятор</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/audits/${audit.id}/results`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Результаты</h3>
                <p className="text-sm text-muted-foreground">Оценки, находки, AI-резюме</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/audits/${audit.id}/presentation`}>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Presentation className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Презентация</h3>
                <p className="text-sm text-muted-foreground">Режим для демонстрации клиенту</p>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Card className="h-full">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold">PDF-отчёты</h3>
              <p className="text-sm text-muted-foreground">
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
            <div className="space-y-3">
              {audit.blocks.map((block: any) => (
                <div key={block.id} className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
                  <span className="text-sm">{block.blockTemplate?.title}</span>
                  {block.score !== null && (
                    <span className={`font-semibold ${getScoreColor(block.score)}`}>{block.score}/100</span>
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
