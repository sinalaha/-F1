import { CalculatorInputs } from "@/types/calculator";
import { AuditAnswerData } from "@/types/audit";

const RESPONSE_TIME_MAP: Record<string, number> = {
  under_5min: 5,
  under_30min: 30,
  under_1hour: 60,
  under_4hours: 240,
  same_day: 480,
  next_day: 1440,
  longer: 2880,
};

const ERROR_FREQUENCY_MAP: Record<string, number> = {
  never: 0,
  rarely: 1,
  weekly: 4,
  daily: 20,
};

const LOST_LEADS_MAP: Record<string, number> = {
  never: 0,
  rarely: 2,
  sometimes: 8,
  often: 20,
  very_often: 40,
};

const BUDGET_MAP: Record<string, number> = {
  under_50k: 50000,
  "50k_150k": 100000,
  "150k_500k": 300000,
  "500k_1m": 750000,
  over_1m: 1500000,
  not_sure: 300000,
};

export function deriveInputsFromAnswers(
  answers: Record<string, AuditAnswerData>,
  currentInputs: Partial<CalculatorInputs>
): Partial<CalculatorInputs> {
  const derived: Partial<CalculatorInputs> = { ...currentInputs };

  const q2 = answers["q-02"];
  if (q2?.numericValue) derived.team_size = q2.numericValue;

  const q4 = answers["q-04"];
  if (q4?.numericValue) derived.leads_per_period = q4.numericValue;

  const q5 = answers["q-05"];
  if (q5?.numericValue) derived.avg_check = q5.numericValue;

  const q7 = answers["q-07"];
  if (q7?.numericValue) derived.employee_manual_hours_per_week_per_person = q7.numericValue * 5;

  const q11 = answers["q-11"];
  if (q11?.numericValue) derived.owner_operational_hours_per_week = q11.numericValue;

  const q13 = answers["q-13"];
  if (q13?.value && RESPONSE_TIME_MAP[q13.value]) {
    derived.response_time_minutes = RESPONSE_TIME_MAP[q13.value];
  }

  const q14 = answers["q-14"];
  const q15 = answers["q-15"];
  if (q15?.numericValue) {
    derived.lost_leads_per_period = q15.numericValue;
  } else if (q14?.value && LOST_LEADS_MAP[q14.value]) {
    derived.lost_leads_per_period = LOST_LEADS_MAP[q14.value];
  }

  const q25 = answers["q-25"];
  if (q25?.value && ERROR_FREQUENCY_MAP[q25.value] !== undefined) {
    derived.error_count_per_period = ERROR_FREQUENCY_MAP[q25.value];
  }

  const q26 = answers["q-26"];
  if (q26?.numericValue) derived.average_error_cost = q26.numericValue;

  const q35 = answers["q-35"];
  if (q35?.numericValue) derived.reporting_hours_per_week = q35.numericValue;

  const q44 = answers["q-44"];
  if (q44?.value && BUDGET_MAP[q44.value]) {
    derived.estimated_automation_cost = BUDGET_MAP[q44.value];
  }

  return derived;
}
