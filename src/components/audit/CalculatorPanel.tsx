"use client";

import { useAuditStore } from "@/stores/audit-store";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { TrendingDown, DollarSign, Clock, AlertTriangle, Calculator } from "lucide-react";
import { motion } from "framer-motion";

function AnimatedNumber({ value, prefix = "" }: { value: number; prefix?: string }) {
  return (
    <motion.span
      key={Math.round(value)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="tabular-nums"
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
    <div className="flex items-center justify-between py-2.5 border-b border-border/30 last:border-0">
      <div className="flex items-center gap-2 text-sm">
        <Icon className={cn("h-4 w-4", colorClass || "text-muted-foreground")} />
        <span className="text-muted-foreground">
          {isEstimated && <span className="text-chart-low mr-1">~</span>}
          {label}
        </span>
      </div>
      <span className={cn("text-sm font-semibold tabular-nums", colorClass)}>
        <AnimatedNumber value={value} />
      </span>
    </div>
  );
}

export function CalculatorPanel() {
  const { calculatorResults, periodMode, setPeriodMode } = useAuditStore();

  if (!calculatorResults) {
    return (
      <div className="p-4 text-center text-muted-foreground text-sm">
        <Calculator className="h-8 w-8 mx-auto mb-2 opacity-50" />
        Начните заполнять вопросы для расчёта
      </div>
    );
  }

  const r = calculatorResults;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-foreground">Калькулятор потерь</h3>
        <div className="flex gap-1">
          {(["month", "quarter", "year"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriodMode(p)}
              className={cn(
                "px-2 py-1 rounded text-xs font-medium transition-colors",
                periodMode === p
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {p === "month" ? "Мес" : p === "quarter" ? "Кв" : "Год"}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-4">
        <div className="text-xs text-destructive/70 mb-1">Общие потери за период</div>
        <div className="text-xl font-bold text-destructive font-display">
          <AnimatedNumber value={r.total_estimated_loss} prefix="~" />
        </div>
      </div>

      <div className="space-y-0">
        <MetricRow label="Потеря заявок" value={r.lost_revenue} icon={TrendingDown} colorClass="text-chart-critical" isEstimated />
        <MetricRow label="Ручной труд" value={r.manual_work_cost} icon={Clock} colorClass="text-chart-low" isEstimated />
        <MetricRow label="Время собственника" value={r.owner_time_cost} icon={DollarSign} colorClass="text-chart-low" isEstimated />
        <MetricRow label="Ошибки" value={r.error_loss} icon={AlertTriangle} colorClass="text-chart-critical" isEstimated />
        <MetricRow label="Отчётность" value={r.reporting_cost} icon={Clock} colorClass="text-muted-foreground" isEstimated />
      </div>

      <div className="rounded-lg bg-chart-high/10 border border-chart-high/20 p-4">
        <div className="text-xs text-chart-high/70 mb-1">Экономия от автоматизации</div>
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold text-chart-high font-display">
            <AnimatedNumber value={r.automation_saving_base} />
          </span>
          <span className="text-xs text-muted-foreground">
            ({formatCurrency(r.automation_saving_low)} — {formatCurrency(r.automation_saving_high)})
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border/60 p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">ROI</div>
          <div className={cn(
            "text-lg font-bold font-display",
            r.roi > 0 ? "text-chart-high" : "text-chart-critical"
          )}>
            {Math.round(r.roi * 100)}%
          </div>
        </div>
        <div className="rounded-lg border border-border/60 p-3 text-center">
          <div className="text-xs text-muted-foreground mb-1">Окупаемость</div>
          <div className="text-lg font-bold font-display text-primary">
            {r.payback_months.toFixed(1)} мес
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-chart-critical/20 bg-chart-critical/5 p-3">
        <div className="text-xs text-muted-foreground mb-1">Цена бездействия (год)</div>
        <div className="text-lg font-bold text-chart-critical font-display">
          <AnimatedNumber value={r.cost_of_inaction_year} prefix="~" />
        </div>
      </div>
    </div>
  );
}
