import { CalculatorInputs, CalculatorResults } from "@/types/calculator";
import { PeriodMode } from "@/types/audit";
import { PERIOD_WEEKS, PERIOD_MONTHS, AUTOMATION_COEFFICIENTS } from "@/constants/calculator-defaults";

export function calculateResults(
  inputs: CalculatorInputs,
  periodMode: PeriodMode
): CalculatorResults {
  const weeks = PERIOD_WEEKS[periodMode];
  const months = PERIOD_MONTHS[periodMode];
  /** Заявки и ошибки вводятся «в месяц» — для дневного режима пропорционально уменьшаем */
  const countScale = periodMode === "day" ? months : 1;

  const lost_revenue =
    inputs.lost_leads_per_period * inputs.avg_check * inputs.conversion_rate * countScale;

  const manual_work_cost =
    inputs.employee_manual_hours_per_week_per_person *
    inputs.team_size *
    inputs.salary_cost_per_hour *
    weeks;

  const owner_time_cost =
    inputs.owner_operational_hours_per_week *
    inputs.owner_hour_value *
    weeks;

  const error_loss =
    inputs.error_count_per_period * inputs.average_error_cost * countScale;

  const reporting_cost =
    inputs.reporting_hours_per_week *
    inputs.salary_cost_per_hour *
    weeks;

  const total_estimated_loss =
    lost_revenue + manual_work_cost + owner_time_cost + error_loss + reporting_cost;

  const automation_saving_low = total_estimated_loss * AUTOMATION_COEFFICIENTS.low;
  const automation_saving_base = total_estimated_loss * AUTOMATION_COEFFICIENTS.base;
  const automation_saving_high = total_estimated_loss * AUTOMATION_COEFFICIENTS.high;

  const roi =
    inputs.estimated_automation_cost > 0
      ? (automation_saving_base - inputs.estimated_automation_cost) /
        inputs.estimated_automation_cost
      : 0;

  const monthly_saving = automation_saving_base / months;
  const payback_months =
    monthly_saving > 0
      ? inputs.estimated_automation_cost / monthly_saving
      : 0;

  const monthly_loss = total_estimated_loss / months;
  const cost_of_inaction_year = monthly_loss * 12;

  return {
    lost_revenue,
    manual_work_cost,
    owner_time_cost,
    error_loss,
    reporting_cost,
    total_estimated_loss,
    automation_saving_low,
    automation_saving_base,
    automation_saving_high,
    roi,
    payback_months,
    cost_of_inaction_year,
    weeks_in_period: weeks,
    months_in_period: months,
  };
}
