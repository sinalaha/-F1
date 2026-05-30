/**
 * Проверка согласованности формул калькулятора.
 * Запуск: npm run validate:calc
 */
const { calculateResults } = await import("../src/lib/calculator/engine.ts");
const { validateCalculatorResults } = await import("../src/lib/calculator/validate.ts");
const { DEFAULT_CALCULATOR_INPUTS } = await import("../src/constants/calculator-defaults.ts");

const modes = ["day", "month", "quarter", "year"];
let failed = 0;

for (const mode of modes) {
  const r = calculateResults({ ...DEFAULT_CALCULATOR_INPUTS }, mode);
  const errors = validateCalculatorResults(r);
  if (errors.length) {
    console.error(`[${mode}]`, errors);
    failed++;
  } else {
    console.log(`[${mode}] OK — total loss: ${Math.round(r.total_estimated_loss)}`);
  }
}

process.exit(failed > 0 ? 1 : 0);
