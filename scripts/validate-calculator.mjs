/**
 * Проверка согласованности формул калькулятора.
 * Запуск: npm run validate:calc
 */
const { calculateResults, annualizeAutomationSaving } = await import("../src/lib/calculator/engine.ts");
const { validateCalculatorResults } = await import("../src/lib/calculator/validate.ts");
const { getLossBreakdown } = await import("../src/lib/calculator/loss-periods.ts");
const { DEFAULT_CALCULATOR_INPUTS, AUTOMATION_COEFFICIENTS } = await import("../src/constants/calculator-defaults.ts");

const modes = ["day", "month", "quarter", "year"];
let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error(message);
    failed++;
  }
}

for (const mode of modes) {
  const r = calculateResults({ ...DEFAULT_CALCULATOR_INPUTS }, mode);
  const errors = validateCalculatorResults(r);
  if (errors.length) {
    console.error(`[${mode}]`, errors);
    failed++;
  } else {
    console.log(`[${mode}] OK — total loss: ${Math.round(r.total_estimated_loss)}`);
  }

  const yearlySaving = annualizeAutomationSaving(r.automation_saving_base, r.months_in_period);
  const inlineSaving =
    r.months_in_period > 0 ? r.automation_saving_base * (12 / r.months_in_period) : 0;
  assert(
    Math.abs(yearlySaving - inlineSaving) < 1,
    `[${mode}] annualizeAutomationSaving mismatch: ${yearlySaving} vs ${inlineSaving}`
  );

  const breakdown = getLossBreakdown(r.cost_of_inaction_year);
  assert(
    Math.abs(breakdown.daily * 365 - breakdown.yearly) < 1,
    `[${mode}] daily breakdown mismatch`
  );
}

const zeroMonths = calculateResults({ ...DEFAULT_CALCULATOR_INPUTS }, "month");
assert(Number.isFinite(zeroMonths.cost_of_inaction_year), "cost_of_inaction_year must be finite");

process.exit(failed > 0 ? 1 : 0);
