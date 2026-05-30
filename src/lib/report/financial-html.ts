import type { CalculatorResults } from "@/types/calculator";
import { getLossBreakdown } from "@/lib/calculator/loss-periods";
import { annualizeAutomationSaving } from "@/lib/calculator/engine";

function formatCurrency(v: number): string {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(v);
}

export function buildLossBreakdownHtml(yearlyLoss: number): string {
  const l = getLossBreakdown(yearlyLoss);
  return `<div class="grid2">
    <div class="card loss"><small>Ежедневные потери</small><strong>${formatCurrency(l.daily)}</strong></div>
    <div class="card loss"><small>Ежемесячные потери</small><strong>${formatCurrency(l.monthly)}</strong></div>
    <div class="card loss"><small>Квартальные потери</small><strong>${formatCurrency(l.quarterly)}</strong></div>
    <div class="card loss"><small>Годовые потери</small><strong>${formatCurrency(l.yearly)}</strong></div>
  </div>`;
}

export function buildFinancialSectionHtml(fin: CalculatorResults): string {
  const yearlySaving = annualizeAutomationSaving(fin.automation_saving_base, fin.months_in_period);
  return `${buildLossBreakdownHtml(fin.cost_of_inaction_year)}
  <div class="grid2">
    <div class="card loss"><small>Потери за период</small><strong>${formatCurrency(fin.total_estimated_loss)}</strong></div>
    <div class="card gain"><small>Экономия (база, год)</small><strong>${formatCurrency(yearlySaving)}</strong></div>
    <div class="card loss"><small>Потеря заявок</small><strong>${formatCurrency(fin.lost_revenue)}</strong></div>
    <div class="card loss"><small>Ручной труд</small><strong>${formatCurrency(fin.manual_work_cost)}</strong></div>
  </div>`;
}

export function buildClientSummaryPrintHtml(data: {
  headline: string;
  overview: string;
  steps: Array<{ emoji: string; title: string; action: string }>;
  quickWins: string[];
  expectedOutcome: string;
  callToAction: string;
}): string {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const stepsHtml = data.steps
    .map(
      (s, i) =>
        `<div class="cs-step"><span class="cs-emoji">${s.emoji}</span><div><strong>${i + 1}. ${esc(s.title)}</strong><p>${esc(s.action)}</p></div></div>`
    )
    .join("");
  const winsHtml = data.quickWins.map((w) => `<li>💡 ${esc(w)}</li>`).join("");
  return `<p class="cs-headline">${esc(data.headline)}</p>
  <div class="cs-overview">${esc(data.overview)}</div>
  <h3 class="cs-sub">Что делать для улучшения бизнеса</h3>
  ${stepsHtml}
  <div class="cs-box"><strong>⚡ Быстрые победы</strong><ul>${winsHtml}</ul></div>
  <div class="cs-outcome"><strong>📈 Ожидаемый результат</strong><p>${esc(data.expectedOutcome)}</p></div>
  <div class="cs-cta">${esc(data.callToAction)}</div>`;
}
