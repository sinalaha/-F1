export interface CalculatorInputs {
  leads_per_period: number;
  avg_check: number;
  conversion_rate: number;
  lost_leads_per_period: number;
  response_time_minutes: number;
  team_size: number;
  owner_operational_hours_per_week: number;
  employee_manual_hours_per_week_per_person: number;
  reporting_hours_per_week: number;
  repeated_tasks_per_day: number;
  error_count_per_period: number;
  average_error_cost: number;
  salary_cost_per_hour: number;
  owner_hour_value: number;
  estimated_automation_cost: number;
}

export interface CalculatorResults {
  lost_revenue: number;
  manual_work_cost: number;
  owner_time_cost: number;
  error_loss: number;
  reporting_cost: number;
  total_estimated_loss: number;
  automation_saving_low: number;
  automation_saving_base: number;
  automation_saving_high: number;
  roi: number;
  payback_months: number;
  cost_of_inaction_year: number;
  weeks_in_period: number;
  months_in_period: number;
}

export interface CalculatorInputMeta {
  key: keyof CalculatorInputs;
  label: string;
  unit: string;
  defaultValue: number;
  source: "manual" | "derived_from_answers" | "inferred";
  confidence: "low" | "medium" | "high";
  isEstimated: boolean;
}
