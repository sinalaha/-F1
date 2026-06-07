import { CalculatorInputs, CalculatorResults } from "@/types/calculator";
import { PeriodMode } from "@/types/audit";
import { PERIOD_WEEKS, PERIOD_MONTHS, AUTOMATION_COEFFICIENTS } from "@/constants/calculator-defaults";
import { warnIfCalculatorInvalid } from "./validate";

function safeNum(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function calculateResults(
  inputs: CalculatorInputs,
  periodMode: PeriodMode
): CalculatorResults {
  const weeks = PERIOD_WEEKS[periodMode] ?? PERIOD_WEEKS.month;
  const months = PERIOD_MONTHS[periodMode] ?? PERIOD_MONTHS.month;
  /** Заявки и ошибки задаются «в месяц» — масштабируем на выбранный период */
  const countScale = months;

  const lost_leads = safeNum(inputs.lost_leads_per_period);
  const avg_check = safeNum(inputs.avg_check);
  const conversion_rate = safeNum(inputs.conversion_rate);
  const team_size = safeNum(inputs.team_size);
  const manual_hours = safeNum(inputs.employee_manual_hours_per_week_per_person);
  const salary_hour = safeNum(inputs.salary_cost_per_hour);
  const owner_hours = safeNum(inputs.owner_operational_hours_per_week);
  const owner_hour_value = safeNum(inputs.owner_hour_value);
  const error_count = safeNum(inputs.error_count_per_period);
  const error_cost = safeNum(inputs.average_error_cost);
  const reporting_hours = safeNum(inputs.reporting_hours_per_week);

  const lost_revenue = lost_leads * avg_check * conversion_rate * countScale;

  const manual_work_cost = manual_hours * team_size * salary_hour * weeks;

  const owner_time_cost = owner_hours * owner_hour_value * weeks;

  const error_loss = error_count * error_cost * countScale;

  const reporting_cost = reporting_hours * salary_hour * weeks;

  const total_estimated_loss =
    lost_revenue + manual_work_cost + owner_time_cost + error_loss + reporting_cost;

  const automation_saving_low = total_estimated_loss * AUTOMATION_COEFFICIENTS.low;
  const automation_saving_base = total_estimated_loss * AUTOMATION_COEFFICIENTS.base;
  const automation_saving_high = total_estimated_loss * AUTOMATION_COEFFICIENTS.high;

  const cost_of_inaction_year = months > 0 ? (total_estimated_loss / months) * 12 : 0;

  const result: CalculatorResults = {
    lost_revenue,
    manual_work_cost,
    owner_time_cost,
    error_loss,
    reporting_cost,
    total_estimated_loss,
    automation_saving_low,
    automation_saving_base,
    automation_saving_high,
    cost_of_inaction_year,
    weeks_in_period: weeks,
    months_in_period: months,
  };

  warnIfCalculatorInvalid(result, `calculateResults:${periodMode}`);
  return result;
}

/** Годовая экономия от автоматизации (для отчётов и сводок). */
export function annualizeAutomationSaving(
  savingForPeriod: number,
  monthsInPeriod: number
): number {
  const saving = safeNum(savingForPeriod);
  if (monthsInPeriod <= 0 || !Number.isFinite(monthsInPeriod)) return 0;
  return saving * (12 / monthsInPeriod);
}
