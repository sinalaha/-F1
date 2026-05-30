import { CalculatorInputs, CalculatorResults } from "@/types/calculator";
import { PeriodMode } from "@/types/audit";
import { PERIOD_WEEKS, PERIOD_MONTHS, AUTOMATION_COEFFICIENTS } from "@/constants/calculator-defaults";
import { warnIfCalculatorInvalid } from "./validate";

export function calculateResults(
  inputs: CalculatorInputs,
  periodMode: PeriodMode
): CalculatorResults {
  const weeks = PERIOD_WEEKS[periodMode];
  const months = PERIOD_MONTHS[periodMode];
  /** Заявки и ошибки задаются «в месяц» — масштабируем на выбранный период */
  const countScale = months;

  const lost_revenue =
    inputs.lost_leads_per_period * inputs.avg_check * inputs.conversion_rate * countScale;

  const manual_work_cost =
    inputs.employee_manual_hours_per_week_per_person *
    inputs.team_size *
    inputs.salary_cost_per_hour *
    weeks;

  const owner_time_cost =
    inputs.owner_operational_hours_per_week * inputs.owner_hour_value * weeks;

  const error_loss =
    inputs.error_count_per_period * inputs.average_error_cost * countScale;

  const reporting_cost =
    inputs.reporting_hours_per_week * inputs.salary_cost_per_hour * weeks;

  const total_estimated_loss =
    lost_revenue + manual_work_cost + owner_time_cost + error_loss + reporting_cost;

  const automation_saving_low = total_estimated_loss * AUTOMATION_COEFFICIENTS.low;
  const automation_saving_base = total_estimated_loss * AUTOMATION_COEFFICIENTS.base;
  const automation_saving_high = total_estimated_loss * AUTOMATION_COEFFICIENTS.high;

  const monthly_loss = total_estimated_loss / months;
  const cost_of_inaction_year = monthly_loss * 12;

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
  if (monthsInPeriod <= 0) return 0;
  return savingForPeriod * (12 / monthsInPeriod);
}
