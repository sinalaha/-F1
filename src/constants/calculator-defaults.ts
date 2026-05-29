import { CalculatorInputs, CalculatorInputMeta } from "@/types/calculator";
import type { PeriodMode } from "@/types/audit";

export const DEFAULT_CALCULATOR_INPUTS: CalculatorInputs = {
  leads_per_period: 100,
  avg_check: 50000,
  conversion_rate: 0.15,
  lost_leads_per_period: 10,
  response_time_minutes: 60,
  team_size: 5,
  owner_operational_hours_per_week: 30,
  employee_manual_hours_per_week_per_person: 15,
  reporting_hours_per_week: 5,
  repeated_tasks_per_day: 10,
  error_count_per_period: 5,
  average_error_cost: 15000,
  salary_cost_per_hour: 500,
  owner_hour_value: 3000,
  estimated_automation_cost: 300000,
};

export const CALCULATOR_INPUT_META: CalculatorInputMeta[] = [
  { key: "leads_per_period", label: "Заявок за период", unit: "шт", defaultValue: 100, source: "derived_from_answers", confidence: "medium", isEstimated: false },
  { key: "avg_check", label: "Средний чек", unit: "₽", defaultValue: 50000, source: "derived_from_answers", confidence: "high", isEstimated: false },
  { key: "conversion_rate", label: "Конверсия", unit: "%", defaultValue: 0.15, source: "inferred", confidence: "low", isEstimated: true },
  { key: "lost_leads_per_period", label: "Потерянных заявок за период", unit: "шт", defaultValue: 10, source: "derived_from_answers", confidence: "medium", isEstimated: true },
  { key: "response_time_minutes", label: "Время ответа на заявку", unit: "мин", defaultValue: 60, source: "derived_from_answers", confidence: "medium", isEstimated: false },
  { key: "team_size", label: "Размер команды", unit: "чел", defaultValue: 5, source: "derived_from_answers", confidence: "high", isEstimated: false },
  { key: "owner_operational_hours_per_week", label: "Часы собственника на операционку", unit: "ч/нед", defaultValue: 30, source: "derived_from_answers", confidence: "medium", isEstimated: false },
  { key: "employee_manual_hours_per_week_per_person", label: "Ручной труд на сотрудника", unit: "ч/нед", defaultValue: 15, source: "derived_from_answers", confidence: "medium", isEstimated: true },
  { key: "reporting_hours_per_week", label: "Часы на отчётность", unit: "ч/нед", defaultValue: 5, source: "derived_from_answers", confidence: "medium", isEstimated: true },
  { key: "repeated_tasks_per_day", label: "Повторяющихся задач в день", unit: "шт", defaultValue: 10, source: "inferred", confidence: "low", isEstimated: true },
  { key: "error_count_per_period", label: "Ошибок за период", unit: "шт", defaultValue: 5, source: "derived_from_answers", confidence: "medium", isEstimated: true },
  { key: "average_error_cost", label: "Средняя стоимость ошибки", unit: "₽", defaultValue: 15000, source: "derived_from_answers", confidence: "low", isEstimated: true },
  { key: "salary_cost_per_hour", label: "Стоимость часа сотрудника", unit: "₽/ч", defaultValue: 500, source: "inferred", confidence: "low", isEstimated: true },
  { key: "owner_hour_value", label: "Стоимость часа собственника", unit: "₽/ч", defaultValue: 3000, source: "inferred", confidence: "low", isEstimated: true },
  { key: "estimated_automation_cost", label: "Оценка стоимости автоматизации", unit: "₽", defaultValue: 300000, source: "manual", confidence: "medium", isEstimated: false },
];

export const PERIOD_WEEKS: Record<PeriodMode, number> = {
  day: 1 / 7,
  month: 4,
  quarter: 13,
  year: 52,
};

export const PERIOD_MONTHS: Record<PeriodMode, number> = {
  day: 1 / 30,
  month: 1,
  quarter: 3,
  year: 12,
};

export const AUTOMATION_COEFFICIENTS = {
  low: 0.15,
  base: 0.30,
  high: 0.45,
};
