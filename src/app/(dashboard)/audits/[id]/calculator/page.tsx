"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency } from "@/lib/utils";
import { calculateResults } from "@/lib/calculator/engine";
import { DEFAULT_CALCULATOR_INPUTS, AUTOMATION_COEFFICIENTS, CALCULATOR_INPUT_META } from "@/constants/calculator-defaults";
import { BRAND_HEX } from "@/constants/brand";
import { CalculatorInputs, CalculatorResults } from "@/types/calculator";
import { PeriodMode, PERIOD_MODE_LABELS, PERIOD_MODES } from "@/types/audit";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Save,
  CheckCircle2,
  Loader2,
  TrendingDown,
  Users,
  AlertTriangle,
  FileText,
  Wallet,
  Link2,
  Ban,
  Zap,
  Info,
} from "lucide-react";

type InputGroup = {
  id: string;
  title: string;
  icon: React.ElementType;
  fields: FieldDef[];
};

type FieldDef = {
  key: keyof CalculatorInputs;
  label: string;
  unit: string;
  hint: string;
  isPercent?: boolean;
};

const INPUT_GROUPS: InputGroup[] = [
  {
    id: "leads",
    title: "Заявки и продажи",
    icon: TrendingDown,
    fields: [
      { key: "leads_per_period", label: "Заявок в месяц", unit: "шт", hint: "Входящих обращений по всем каналам" },
      { key: "avg_check", label: "Средний чек", unit: "₽", hint: "Средняя сумма одной сделки" },
      { key: "conversion_rate", label: "Конверсия в сделку", unit: "%", hint: "% заявок, ставших оплатой", isPercent: true },
      { key: "lost_leads_per_period", label: "Теряется заявок в месяц", unit: "шт", hint: "Не дошедших до ответа менеджера" },
      { key: "response_time_minutes", label: "Среднее время ответа", unit: "мин", hint: "От заявки до первого контакта" },
    ],
  },
  {
    id: "team",
    title: "Команда и рутина",
    icon: Users,
    fields: [
      { key: "team_size", label: "Количество сотрудников", unit: "чел", hint: "Включая вас" },
      { key: "employee_manual_hours_per_week_per_person", label: "Ручная рутина на сотрудника", unit: "ч/нед", hint: "Повторяющиеся задачи, которые можно автоматизировать" },
      { key: "salary_cost_per_hour", label: "Стоимость часа сотрудника", unit: "₽/ч", hint: "Средняя по команде (с налогами)" },
      { key: "owner_operational_hours_per_week", label: "Часы собственника на операционку", unit: "ч/нед", hint: "Не стратегические задачи" },
      { key: "owner_hour_value", label: "Стоимость часа собственника", unit: "₽/ч", hint: "Ваша субъективная оценка" },
    ],
  },
  {
    id: "errors",
    title: "Ошибки и потери",
    icon: AlertTriangle,
    fields: [
      { key: "error_count_per_period", label: "Ошибок в месяц", unit: "шт", hint: "Влияющих на клиента или деньги" },
      { key: "average_error_cost", label: "Средняя стоимость ошибки", unit: "₽", hint: "Потеря сделки, переработка, возврат" },
    ],
  },
  {
    id: "reporting",
    title: "Отчётность и коммуникации",
    icon: FileText,
    fields: [
      { key: "reporting_hours_per_week", label: "Часы на отчётность в неделю", unit: "ч/нед", hint: "По всей команде суммарно" },
      { key: "repeated_tasks_per_day", label: "Повторяющихся задач в день", unit: "шт", hint: "Статусы, уведомления, пересылки" },
    ],
  },
  {
    id: "investment",
    title: "Инвестиция (для ROI)",
    icon: Wallet,
    fields: [
      { key: "estimated_automation_cost", label: "Бюджет на автоматизацию", unit: "₽", hint: "Ориентировочный бюджет внедрения" },
    ],
  },
];

function AnimatedValue({ value, prefix = "" }: { value: number; prefix?: string }) {
  return (
    <motion.span
      key={Math.round(value)}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="tabular-nums font-mono"
    >
      {prefix}{formatCurrency(value)}
    </motion.span>
  );
}

export default function CalculatorPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.id as string;

  const [inputs, setInputs] = useState<CalculatorInputs>({ ...DEFAULT_CALCULATOR_INPUTS });
  const [sources, setSources] = useState<Record<string, string>>({});
  const [periodMode, setPeriodMode] = useState<PeriodMode>("month");
  const [results, setResults] = useState<CalculatorResults | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    Object.fromEntries(INPUT_GROUPS.map((g) => [g.id, true]))
  );
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [companyName, setCompanyName] = useState("");
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/audits/${auditId}`).then((r) => r.json()),
      fetch(`/api/audits/${auditId}/calculator`).then((r) => r.json()),
    ]).then(([audit, savedInputs]) => {
      setCompanyName(audit.client?.companyName || "");
      if (audit.periodMode) setPeriodMode(audit.periodMode);

      const loaded = { ...DEFAULT_CALCULATOR_INPUTS };
      const srcMap: Record<string, string> = {};
      if (Array.isArray(savedInputs)) {
        for (const inp of savedInputs) {
          if (inp.key in loaded) {
            (loaded as any)[inp.key] = inp.value;
            srcMap[inp.key] = inp.source || "manual";
          }
        }
      }
      setInputs(loaded);
      setSources(srcMap);
      setLoading(false);
    });
  }, [auditId]);

  useEffect(() => {
    const r = calculateResults(inputs, periodMode);
    setResults(r);
  }, [inputs, periodMode]);

  const saveInputs = useCallback(async (currentInputs: CalculatorInputs) => {
    setSaveStatus("saving");
    try {
      const toSave = Object.entries(currentInputs).map(([key, value]) => ({
        key,
        value: value as number,
        source: sources[key] || "manual",
      }));
      await fetch(`/api/audits/${auditId}/calculator`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inputs: toSave }),
      });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [auditId, sources]);

  const handleInputChange = (key: keyof CalculatorInputs, rawValue: number) => {
    const value = isNaN(rawValue) ? 0 : rawValue;
    const newInputs = { ...inputs, [key]: value };
    setInputs(newInputs);
    setSources((prev) => ({ ...prev, [key]: "manual" }));

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveInputs(newInputs), 1500);
  };

  const resetField = (key: keyof CalculatorInputs) => {
    handleInputChange(key, DEFAULT_CALCULATOR_INPUTS[key]);
  };

  const resetAll = () => {
    setInputs({ ...DEFAULT_CALCULATOR_INPUTS });
    setSources({});
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveInputs({ ...DEFAULT_CALCULATOR_INPUTS }), 500);
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePeriodModeChange = useCallback(
    (mode: PeriodMode) => {
      setPeriodMode(mode);
      fetch(`/api/audits/${auditId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodMode: mode }),
      }).catch(() => {});
    },
    [auditId]
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Загрузка калькулятора...</span>
        </div>
      </div>
    );
  }

  const r = results;
  const totalLoss = r?.total_estimated_loss || 0;
  const lossBreakdown = r ? [
    { label: "Потери на заявках", value: r.lost_revenue, color: "text-status-red", pct: totalLoss > 0 ? (r.lost_revenue / totalLoss) * 100 : 0 },
    { label: "Ручная работа команды", value: r.manual_work_cost, color: "text-status-yellow", pct: totalLoss > 0 ? (r.manual_work_cost / totalLoss) * 100 : 0 },
    { label: "Время собственника", value: r.owner_time_cost, color: "text-status-yellow", pct: totalLoss > 0 ? (r.owner_time_cost / totalLoss) * 100 : 0 },
    { label: "Ошибки и переработки", value: r.error_loss, color: "text-status-red", pct: totalLoss > 0 ? (r.error_loss / totalLoss) * 100 : 0 },
    { label: "Отчётность и согласования", value: r.reporting_cost, color: "text-muted-foreground", pct: totalLoss > 0 ? (r.reporting_cost / totalLoss) * 100 : 0 },
  ] : [];

  const dailyLoss = r ? r.cost_of_inaction_year / 365 : 0;
  const monthlyLoss = r ? r.cost_of_inaction_year / 12 : 0;
  const quarterlyLoss = r ? r.cost_of_inaction_year / 4 : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="h-12 border-b border-[hsl(var(--color-border)/0.3)] flex items-center justify-between px-4 glass-panel sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}/run`)} className="gap-1">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">К аудиту</span>
          </Button>
          <div className="h-4 w-px bg-[hsl(var(--color-border)/0.4)]" />
          <div className="flex items-center gap-2">
            <span className="text-primary font-bold text-sm">AI</span>
            <span className="font-semibold text-sm">Delivery</span>
            <span className="text-muted-foreground text-xs">/</span>
            <span className="text-xs text-muted-foreground">Финансовая модель</span>
          </div>
          {companyName && (
            <>
              <div className="h-4 w-px bg-[hsl(var(--color-border)/0.4)] hidden sm:block" />
              <span className="text-sm font-medium truncate max-w-[180px] hidden sm:inline">{companyName}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            {saveStatus === "saving" && <div className="h-2 w-2 rounded-full bg-status-yellow animate-save-pulse" />}
            {saveStatus === "saved" && <CheckCircle2 className="h-3.5 w-3.5 text-status-green" />}
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              {saveStatus === "saving" ? "Сохранение..." : saveStatus === "saved" ? "Сохранено" : ""}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => { saveInputs(inputs); router.push(`/audits/${auditId}/run`); }}
            className="gap-1"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Сохранить</span>
          </Button>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row">
        {/* Left — Input Form */}
        <aside className="w-full lg:w-[400px] border-r border-[hsl(var(--color-border)/0.3)] overflow-y-auto scrollbar-thin lg:h-[calc(100vh-48px)]">
          <div className="p-4 space-y-2">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-semibold">Параметры бизнеса</h2>
              <button onClick={resetAll} className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors">
                <RotateCcw className="h-3 w-3" />
                Сбросить всё
              </button>
            </div>

            {INPUT_GROUPS.map((group) => {
              const isOpen = expandedGroups[group.id];
              const GroupIcon = group.icon;
              return (
                <div key={group.id} className="rounded-lg border border-[hsl(var(--color-border)/0.3)] overflow-hidden">
                  <button
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium hover:bg-secondary/30 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <GroupIcon className="h-4 w-4 text-primary" />
                      {group.title}
                    </div>
                    {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 space-y-3 border-t border-[hsl(var(--color-border)/0.2)]">
                      {group.fields.map((field) => {
                        const meta = CALCULATOR_INPUT_META.find((m) => m.key === field.key);
                        const src = sources[field.key];
                        const isFromAudit = src === "derived_from_answers";
                        const rawVal = inputs[field.key];
                        const displayVal = field.isPercent ? rawVal * 100 : rawVal;

                        return (
                          <div key={field.key} className="pt-3">
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-medium text-foreground">{field.label}</label>
                              <div className="flex items-center gap-1">
                                {isFromAudit && (
                                  <span className="text-[10px] text-primary flex items-center gap-0.5">
                                    <Link2 className="h-2.5 w-2.5" />
                                    Из аудита
                                  </span>
                                )}
                                {meta?.isEstimated && !isFromAudit && (
                                  <span className="text-[10px] text-status-yellow flex items-center gap-0.5">~ оценка</span>
                                )}
                                <button
                                  onClick={() => resetField(field.key)}
                                  className="text-muted-foreground hover:text-foreground ml-1"
                                  title="Сбросить к значению по умолчанию"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                            <div className="relative">
                              <input
                                type="number"
                                value={displayVal || ""}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  handleInputChange(field.key, field.isPercent ? v / 100 : v);
                                }}
                                className="w-full h-9 rounded-md border border-[hsl(var(--color-border)/0.4)] bg-[hsl(var(--color-bg-panel))] px-3 pr-12 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary/50 focus:border-primary/50 transition-colors"
                                placeholder="0"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                                {field.unit}
                              </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground/70 mt-1">{field.hint}</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right — Results */}
        <main className="flex-1 overflow-y-auto scrollbar-thin lg:h-[calc(100vh-48px)]">
          <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-6">
            {/* Period toggle */}
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Результаты расчёта</h2>
              <div className="flex rounded-lg border border-[hsl(var(--color-border)/0.4)] overflow-hidden">
                {PERIOD_MODES.map((p) => (
                  <button
                    key={p}
                    onClick={() => handlePeriodModeChange(p)}
                    className={cn(
                      "px-3 py-1.5 text-xs font-medium transition-all",
                      periodMode === p
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--color-bg-elevated))]"
                    )}
                  >
                    {PERIOD_MODE_LABELS[p]}
                  </button>
                ))}
              </div>
            </div>

            {/* Block 1: Loss breakdown */}
            <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] p-5">
              <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-status-red" />
                Откуда утекают деньги
              </h3>
              <div className="space-y-3">
                {lossBreakdown.map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{item.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-muted-foreground font-mono w-10 text-right">{item.pct.toFixed(0)}%</span>
                      <span className={cn("text-sm font-semibold font-mono w-28 text-right", item.color)}>
                        <AnimatedValue value={item.value} prefix="~" />
                      </span>
                    </div>
                  </div>
                ))}
                <div className="border-t border-[hsl(var(--color-border)/0.3)] pt-3 flex items-center justify-between">
                  <span className="text-sm font-semibold">Итого потери за период</span>
                  <span className="text-xl font-bold text-status-red font-mono">
                    <AnimatedValue value={totalLoss} prefix="~" />
                  </span>
                </div>
              </div>
              {/* Stacked bar */}
              {totalLoss > 0 && (
                <div className="flex h-3 rounded-full overflow-hidden mt-4 bg-secondary">
                  {lossBreakdown.map((item, i) => (
                    <div
                      key={i}
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${item.pct}%`,
                        backgroundColor: i === 0 ? "#FF4444" : i === 1 ? "#FFB800" : i === 2 ? "#FF8C00" : i === 3 ? "#FF4444" : BRAND_HEX.accent,
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Block 2: Automation effect */}
            {r && (
              <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] p-5">
                <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Zap className="h-4 w-4 text-primary" />
                  Что даст внедрение
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { label: "Консервативный", factor: AUTOMATION_COEFFICIENTS.low, value: r.automation_saving_low, border: "border-muted-foreground/20" },
                    { label: "Базовый", factor: AUTOMATION_COEFFICIENTS.base, value: r.automation_saving_base, border: "border-status-green/30 ring-1 ring-status-green/10" },
                    { label: "Оптимистичный", factor: AUTOMATION_COEFFICIENTS.high, value: r.automation_saving_high, border: "border-primary/20" },
                  ].map((s) => (
                    <div key={s.label} className={cn("rounded-lg border p-4 text-center", s.border)}>
                      <div className="text-[11px] text-muted-foreground mb-1">
                        {s.label} (−{(s.factor * 100).toFixed(0)}%)
                      </div>
                      <div className="text-lg font-bold font-mono text-status-green">
                        <AnimatedValue value={s.value} />
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        {formatCurrency(s.value / (r.months_in_period || 1))}
                        {periodMode === "day" ? "/день" : "/мес"}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground/60 mt-3 text-center">
                  Расчёт на основе отраслевых коэффициентов AI Delivery
                </p>
              </div>
            )}

            {/* Block 3: ROI */}
            {r && (
              <div className="rounded-lg border border-[hsl(var(--color-border)/0.3)] p-5">
                <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-primary" />
                  ROI и окупаемость
                </h3>
                {inputs.estimated_automation_cost > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[
                      { label: "Инвестиция", value: formatCurrency(inputs.estimated_automation_cost), color: "text-foreground" },
                      { label: "Экономия/год (базовый)", value: formatCurrency(r.automation_saving_base * (12 / r.months_in_period)), color: "text-status-green" },
                      { label: "ROI", value: `${Math.round(r.roi * 100)}%`, color: r.roi > 0 ? "text-status-green" : "text-status-red" },
                      { label: "Окупаемость", value: `${r.payback_months.toFixed(1)} мес`, color: "text-primary" },
                      { label: "Чистая выгода / 1 год", value: formatCurrency(r.automation_saving_base * (12 / r.months_in_period) - inputs.estimated_automation_cost), color: "text-status-green" },
                      { label: "Чистая выгода / 3 года", value: formatCurrency(r.automation_saving_base * (36 / r.months_in_period) - inputs.estimated_automation_cost), color: "text-status-green" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border border-[hsl(var(--color-border)/0.2)] bg-[hsl(var(--color-bg-panel)/0.5)] p-3 text-center">
                        <div className="text-[11px] text-muted-foreground mb-1">{item.label}</div>
                        <div className={cn("text-lg font-bold font-mono", item.color)}>{item.value}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Info className="h-6 w-6 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Укажите бюджет внедрения для расчёта ROI</p>
                    <button
                      onClick={() => {
                        setExpandedGroups((p) => ({ ...p, investment: true }));
                        document.getElementById("field-estimated_automation_cost")?.focus();
                      }}
                      className="text-xs text-primary hover:underline mt-1"
                    >
                      Перейти к полю &rarr;
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Block 4: Cost of inaction */}
            {r && (
              <div className="rounded-lg border border-status-red/20 bg-status-red/5 p-5">
                <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Ban className="h-4 w-4 text-status-red" />
                  Цена бездействия
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="text-center">
                    <div className="text-[11px] text-muted-foreground mb-1">За день</div>
                    <div className="text-lg font-bold font-mono text-status-red">
                      <AnimatedValue value={dailyLoss} prefix="~" />
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[11px] text-muted-foreground mb-1">За месяц</div>
                    <div className="text-lg font-bold font-mono text-status-red">
                      <AnimatedValue value={monthlyLoss} prefix="~" />
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[11px] text-muted-foreground mb-1">За квартал</div>
                    <div className="text-lg font-bold font-mono text-status-red">
                      <AnimatedValue value={quarterlyLoss} prefix="~" />
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-[11px] text-muted-foreground mb-1">За год</div>
                    <div className="text-xl font-bold font-mono text-status-red">
                      <AnimatedValue value={r.cost_of_inaction_year} prefix="~" />
                    </div>
                  </div>
                </div>
                {periodMode !== "day" && (
                <p className="text-center text-xs text-muted-foreground mt-3">
                  Каждый день без изменений = <span className="text-status-red font-mono font-semibold">~{formatCurrency(dailyLoss)}</span> потерь
                </p>
                )}
              </div>
            )}

            {/* Block 5: Methodology */}
            <details className="rounded-lg border border-[hsl(var(--color-border)/0.3)]">
              <summary className="px-5 py-3 text-sm font-medium cursor-pointer hover:bg-secondary/30 transition-colors flex items-center gap-2">
                <Info className="h-4 w-4 text-muted-foreground" />
                Как рассчитаны значения
              </summary>
              <div className="px-5 pb-4 border-t border-[hsl(var(--color-border)/0.2)]">
                <div className="space-y-2 mt-3">
                  {CALCULATOR_INPUT_META.map((meta) => {
                    const src = sources[meta.key];
                    return (
                      <div key={meta.key} className="flex items-center justify-between text-xs py-1 border-b border-[hsl(var(--color-border)/0.15)] last:border-0">
                        <span className="text-muted-foreground">{meta.label}</span>
                        <Badge variant={src === "derived_from_answers" ? "default" : src === "manual" ? "outline" : "secondary"} className="text-[10px]">
                          {src === "derived_from_answers" ? "Из аудита" : src === "manual" ? "Вручную" : "Коэффициент"}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
                <button onClick={resetAll} className="text-xs text-primary hover:underline mt-3 flex items-center gap-1">
                  <RotateCcw className="h-3 w-3" />
                  Сбросить все к значениям по умолчанию
                </button>
              </div>
            </details>

            {/* Bottom save bar */}
            <div className="flex justify-center pb-8">
              <Button
                size="lg"
                onClick={() => { saveInputs(inputs); router.push(`/audits/${auditId}/run`); }}
                className="gap-2"
              >
                <Save className="h-4 w-4" />
                Сохранить и вернуться к аудиту
              </Button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
