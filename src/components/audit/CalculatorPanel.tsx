"use client";

import { useAuditStore } from "@/stores/audit-store";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { TrendingDown, DollarSign, Clock, AlertTriangle, Calculator, Ban, ExternalLink } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { PERIOD_MODE_SHORT_LABELS, PERIOD_MODES } from "@/types/audit";

function AnimatedNumber({ value, prefix = "" }: { value: number; prefix?: string }) {
  return (
    <motion.span
      key={Math.round(value)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="tabular-nums font-mono"
    >
      {prefix}{formatCurrency(value)}
    </motion.span>
  );
}

interface MetricRowProps {
  label: string;
  value: number;
  icon: React.ElementType;
  isEstimated?: boolean;
  colorClass?: string;
}

function MetricRow({ label, value, icon: Icon, isEstimated, colorClass }: MetricRowProps) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-[hsl(var(--color-border)/0.15)] last:border-0">
      <div className="flex items-center gap-2 text-sm">
        <Icon className={cn("h-3.5 w-3.5", colorClass || "text-muted-foreground")} />
        <span className="text-muted-foreground text-[13px]">
          {isEstimated && <span className="text-status-yellow mr-1">~</span>}
          {label}
        </span>
      </div>
      <span className={cn("text-sm font-semibold font-mono", colorClass)}>
        <AnimatedNumber value={value} />
      </span>
    </div>
  );
}

export function CalculatorPanel() {
  const { auditId, calculatorResults, periodMode, setPeriodMode } = useAuditStore();

  if (!calculatorResults) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
          <Calculator className="h-6 w-6 text-primary/50" />
        </div>
        <p className="text-sm text-muted-foreground mb-1">Финансовая модель</p>
        <p className="text-xs text-muted-foreground/70 max-w-[200px]">
          Заполните данные о заявках, команде и процессах для расчёта потерь
        </p>
      </div>
    );
  }

  const r = calculatorResults;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Финансовая модель</h3>
        <div className="flex rounded-lg border border-[hsl(var(--color-border)/0.4)] overflow-hidden">
          {PERIOD_MODES.map((p) => (
            <button
              key={p}
              onClick={() => setPeriodMode(p)}
              className={cn(
                "px-2.5 py-1 text-[11px] font-medium transition-all",
                periodMode === p
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
            >
              {PERIOD_MODE_SHORT_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Total losses */}
      <div className="rounded-lg bg-status-red/8 border border-status-red/15 p-4">
        <div className="text-[11px] text-status-red/70 uppercase tracking-wider mb-1.5">Потери за период</div>
        <div className="text-2xl font-bold text-status-red font-mono">
          <AnimatedNumber value={r.total_estimated_loss} prefix="~" />
        </div>
      </div>

      {/* Breakdown */}
      <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] bg-[hsl(var(--color-bg-panel)/0.5)] px-3 py-1">
        <MetricRow label="Потеря заявок" value={r.lost_revenue} icon={TrendingDown} colorClass="text-chart-critical" isEstimated />
        <MetricRow label="Ручной труд" value={r.manual_work_cost} icon={Clock} colorClass="text-chart-low" isEstimated />
        <MetricRow label="Время собственника" value={r.owner_time_cost} icon={DollarSign} colorClass="text-chart-low" isEstimated />
        <MetricRow label="Ошибки" value={r.error_loss} icon={AlertTriangle} colorClass="text-chart-critical" isEstimated />
        <MetricRow label="Отчётность" value={r.reporting_cost} icon={Clock} colorClass="text-muted-foreground" isEstimated />
      </div>

      {/* Automation savings */}
      <div className="rounded-lg bg-status-green/8 border border-status-green/15 p-4">
        <div className="text-[11px] text-status-green/70 uppercase tracking-wider mb-1.5">Эффект автоматизации</div>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold text-status-green font-mono">
            <AnimatedNumber value={r.automation_saving_base} />
          </span>
        </div>
        <div className="text-[11px] text-muted-foreground mt-1 font-mono">
          {formatCurrency(r.automation_saving_low)} — {formatCurrency(r.automation_saving_high)}
        </div>
      </div>

      {/* ROI and Payback */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] bg-[hsl(var(--color-bg-panel)/0.5)] p-3 text-center">
          <div className="text-[11px] text-muted-foreground mb-1">ROI</div>
          <div className={cn(
            "text-xl font-bold font-mono",
            r.roi > 0 ? "text-status-green" : "text-chart-critical"
          )}>
            {Math.round(r.roi * 100)}%
          </div>
        </div>
        <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] bg-[hsl(var(--color-bg-panel)/0.5)] p-3 text-center">
          <div className="text-[11px] text-muted-foreground mb-1">Окупаемость</div>
          <div className="text-xl font-bold font-mono text-primary">
            {r.payback_months.toFixed(1)} мес
          </div>
        </div>
      </div>

      {/* Cost of inaction */}
      <div className="rounded-lg border border-status-red/20 bg-status-red/5 p-3">
        <div className="flex items-center gap-1.5 mb-1">
          <Ban className="h-3 w-3 text-status-red/60" />
          <span className="text-[11px] text-muted-foreground">Стоимость бездействия (год)</span>
        </div>
        <div className="text-lg font-bold text-status-red font-mono">
          <AnimatedNumber value={r.cost_of_inaction_year} prefix="~" />
        </div>
      </div>

      {/* Link to full calculator */}
      {auditId && (
        <Link
          href={`/audits/${auditId}/calculator`}
          className="flex items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors btn-press"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Открыть полную модель
        </Link>
      )}
    </div>
  );
}
