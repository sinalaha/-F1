import type { CalculatorResults } from "@/types/calculator";
import { AUTOMATION_COEFFICIENTS } from "@/constants/calculator-defaults";

const TOLERANCE = 1;

function assertClose(label: string, actual: number, expected: number, errors: string[]): void {
  if (Math.abs(actual - expected) > TOLERANCE) {
    errors.push(`${label}: ожидалось ${expected}, получено ${actual}`);
  }
}

/** Проверка внутренней согласованности результатов калькулятора (dev / тесты). */
export function validateCalculatorResults(r: CalculatorResults): string[] {
  const errors: string[] = [];

  const partsSum =
    r.lost_revenue +
    r.manual_work_cost +
    r.owner_time_cost +
    r.error_loss +
    r.reporting_cost;

  assertClose("total_estimated_loss", r.total_estimated_loss, partsSum, errors);

  assertClose(
    "automation_saving_low",
    r.automation_saving_low,
    r.total_estimated_loss * AUTOMATION_COEFFICIENTS.low,
    errors
  );
  assertClose(
    "automation_saving_base",
    r.automation_saving_base,
    r.total_estimated_loss * AUTOMATION_COEFFICIENTS.base,
    errors
  );
  assertClose(
    "automation_saving_high",
    r.automation_saving_high,
    r.total_estimated_loss * AUTOMATION_COEFFICIENTS.high,
    errors
  );

  if (r.months_in_period > 0) {
    const monthlyLoss = r.total_estimated_loss / r.months_in_period;
    assertClose("cost_of_inaction_year", r.cost_of_inaction_year, monthlyLoss * 12, errors);
  } else if (r.cost_of_inaction_year !== 0) {
    errors.push("cost_of_inaction_year должен быть 0 при months_in_period <= 0");
  }

  if (r.months_in_period <= 0 || r.weeks_in_period <= 0) {
    errors.push("months_in_period и weeks_in_period должны быть > 0");
  }

  for (const key of [
    "lost_revenue",
    "manual_work_cost",
    "owner_time_cost",
    "error_loss",
    "reporting_cost",
    "total_estimated_loss",
    "automation_saving_base",
    "cost_of_inaction_year",
  ] as const) {
    if (!Number.isFinite(r[key]) || r[key] < 0) {
      errors.push(`${key}: некорректное значение ${r[key]}`);
    }
  }

  return errors;
}

/** В dev при несогласованности пишет предупреждение в консоль. */
export function warnIfCalculatorInvalid(r: CalculatorResults, context = "calculator"): void {
  if (process.env.NODE_ENV === "production") return;
  const errors = validateCalculatorResults(r);
  if (errors.length > 0) {
    console.warn(`[${context}] Проверка расчётов:`, errors);
  }
}
