"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, BarChart3, Clock, CheckCircle2, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn, getScoreColor, getScoreLabel } from "@/lib/utils";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { parseApiJson } from "@/lib/parse-api-response";

interface AuditListItem {
  id: string;
  title: string;
  status: string;
  periodMode: string;
  progress: number;
  createdAt: string;
  globalScore: number | null;
  client: {
    companyName: string;
    contactName: string | null;
    industry: string | null;
  };
}

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "success" | "warning" | "outline"; icon: React.ElementType }> = {
  draft: { label: "Черновик", variant: "outline", icon: Clock },
  in_progress: { label: "В процессе", variant: "warning", icon: BarChart3 },
  completed: { label: "Завершён", variant: "success", icon: CheckCircle2 },
  archived: { label: "Архив", variant: "secondary", icon: Archive },
};

const STATUS_FILTERS = [
  { value: "all", label: "Все" },
  { value: "draft", label: "Черновики" },
  { value: "in_progress", label: "В процессе" },
  { value: "completed", label: "Завершённые" },
  { value: "archived", label: "Архив" },
] as const;

export default function AuditsPage() {
  const [audits, setAudits] = useState<AuditListItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadError("");
      try {
        const r = await fetch("/api/audits");
        const text = await r.text();
        const data = parseApiJson<AuditListItem[] | { error?: string }>(text, r.status, r.ok);
        if (cancelled) return;
        if (!Array.isArray(data)) {
          setAudits([]);
          setLoadError("Некорректный ответ списка аудитов");
          return;
        }
        setAudits(data);
      } catch (e) {
        if (!cancelled) {
          setAudits([]);
          setLoadError((e as Error).message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = audits.filter((a) => {
    const matchesSearch =
      a.client.companyName.toLowerCase().includes(search.toLowerCase()) ||
      (a.client.contactName || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const archiveAudit = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    await fetch(`/api/audits/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "archived" }),
    });
    setAudits((prev) => prev.map((a) => (a.id === id ? { ...a, status: "archived" } : a)));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Аудиты</h1>
          <p className="text-muted-foreground mt-1">Все аудиты эффективности бизнеса</p>
        </div>
        <Link href="/audits/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Создать аудит
          </Button>
        </Link>
      </div>

      {loadError && (
        <p className="text-sm text-destructive mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
          {loadError}
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Поиск по компании..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex rounded-lg border border-[hsl(var(--color-border)/0.4)] overflow-hidden w-fit">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                "px-3 py-2 text-xs font-medium transition-all whitespace-nowrap",
                statusFilter === f.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--color-bg-elevated))]"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-lg border border-[hsl(var(--color-border)/0.3)] p-5 animate-pulse">
              <div className="h-5 bg-secondary rounded w-1/3 mb-3" />
              <div className="h-4 bg-secondary rounded w-1/4" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed border-[hsl(var(--color-border)/0.4)]">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="h-14 w-14 rounded-xl bg-primary/8 border border-primary/15 flex items-center justify-center mb-4">
              <BarChart3 className="h-7 w-7 text-primary/40" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Нет аудитов</h3>
            <p className="text-sm text-muted-foreground mb-6">Создайте первый аудит для начала работы</p>
            <Link href="/audits/new">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Создать аудит
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-2">
          {filtered.map((audit) => {
            const sc = statusConfig[audit.status] || statusConfig.draft;
            const StatusIcon = sc.icon;
            return (
              <Link key={audit.id} href={`/audits/${audit.id}`}>
                <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] bg-card hover:border-primary/25 hover:shadow-panel-hover transition-all duration-200 cursor-pointer">
                  <div className="flex items-center gap-4 sm:gap-6 p-4 sm:p-5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                        <h3 className="font-semibold truncate">{audit.client.companyName}</h3>
                        <Badge variant={sc.variant} className="text-[11px]">
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {sc.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
                        {audit.client.contactName && <span>{audit.client.contactName}</span>}
                        <span>{format(new Date(audit.createdAt), "d MMM yyyy", { locale: ru })}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Progress value={audit.progress} className="h-1 flex-1 max-w-[200px]" />
                        <span className="text-[11px] text-muted-foreground font-mono">{Math.round(audit.progress)}%</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {audit.globalScore !== null && (
                        <div className="text-right">
                          <div className={cn("text-2xl font-bold font-mono", getScoreColor(audit.globalScore))}>
                            {audit.globalScore}
                          </div>
                          <div className="text-[11px] text-muted-foreground">{getScoreLabel(audit.globalScore)}</div>
                        </div>
                      )}
                      {audit.status !== "archived" && (
                        <button
                          onClick={(e) => archiveAudit(e, audit.id)}
                          className="h-8 w-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--color-bg-elevated))] transition-colors"
                          title="Архивировать"
                        >
                          <Archive className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
