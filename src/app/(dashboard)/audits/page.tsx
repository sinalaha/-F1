"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, BarChart3, Clock, CheckCircle2, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getScoreColor, getScoreLabel } from "@/lib/utils";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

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

export default function AuditsPage() {
  const [audits, setAudits] = useState<AuditListItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audits")
      .then((r) => r.json())
      .then(setAudits)
      .finally(() => setLoading(false));
  }, []);

  const filtered = audits.filter(
    (a) =>
      a.client.companyName.toLowerCase().includes(search.toLowerCase()) ||
      (a.client.contactName || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold">Аудиты</h1>
          <p className="text-muted-foreground mt-1">Все аудиты эффективности бизнеса</p>
        </div>
        <Link href="/audits/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Новый аудит
          </Button>
        </Link>
      </div>

      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Поиск по компании..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-secondary rounded w-1/3 mb-2" />
                <div className="h-4 bg-secondary rounded w-1/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <BarChart3 className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="font-semibold text-lg mb-1">Нет аудитов</h3>
            <p className="text-sm text-muted-foreground mb-6">Создайте первый аудит для клиента</p>
            <Link href="/audits/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Создать аудит
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((audit) => {
            const sc = statusConfig[audit.status] || statusConfig.draft;
            const StatusIcon = sc.icon;
            return (
              <Link key={audit.id} href={`/audits/${audit.id}`}>
                <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-6 p-5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold truncate">{audit.client.companyName}</h3>
                        <Badge variant={sc.variant}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {sc.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        {audit.client.contactName && <span>{audit.client.contactName}</span>}
                        <span>{format(new Date(audit.createdAt), "d MMM yyyy", { locale: ru })}</span>
                        <span>Прогресс: {Math.round(audit.progress)}%</span>
                      </div>
                    </div>
                    {audit.globalScore !== null && (
                      <div className="text-right">
                        <div className={`font-display text-2xl font-bold ${getScoreColor(audit.globalScore)}`}>
                          {audit.globalScore}
                        </div>
                        <div className="text-xs text-muted-foreground">{getScoreLabel(audit.globalScore)}</div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
