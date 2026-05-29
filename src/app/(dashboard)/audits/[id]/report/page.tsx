"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ReportViewer } from "@/components/report/ReportViewer";
import { buildReportDataFromClientPayload } from "@/lib/report/build-report-data";
import type { ReportData } from "@/lib/report/report-types";

export default function AuditReportPage() {
  const params = useParams();
  const auditId = params.id as string;
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/audits/${auditId}`).then((r) => r.json()),
      fetch(`/api/audits/${auditId}/calculator`).then((r) => r.json()),
    ])
      .then(([audit, calculatorInputs]) => {
        if (!audit?.id || audit.error) {
          setData(null);
          return;
        }
        const inputs = Array.isArray(calculatorInputs)
          ? calculatorInputs.map((i: { key: string; value: number }) => ({ key: i.key, value: i.value }))
          : [];
        setData(
          buildReportDataFromClientPayload({
            ...audit,
            calculatorInputs: inputs,
          })
        );
      })
      .finally(() => setLoading(false));
  }, [auditId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-primary animate-save-pulse" />
          <span className="text-sm text-muted-foreground">Загрузка PDF-отчёта...</span>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Аудит не найден
      </div>
    );
  }

  return <ReportViewer auditId={auditId} data={data} />;
}
