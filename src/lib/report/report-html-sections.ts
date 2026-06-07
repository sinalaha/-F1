import { BRAND_HEX } from "@/constants/brand";
import type { AutomationMapStep } from "./automation-map";
import type { ClientImprovementSummary } from "./automation-map";

/** Ссылка для кнопки «Обсудить внедрение» в PDF (кликабельна после скачивания). */
export const REPORT_CTA_URL =
  process.env.CTA_URL ||
  process.env.NEXT_PUBLIC_CTA_URL ||
  "mailto:hello@ai-delivery.shop?subject=Обсудить%20внедрение%20автоматизации";

export function escHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** CSS карты автоматизации для светлого PDF (A4, 4×2). */
export const AUTOMATION_MAP_PRINT_CSS = `
.map-wrap{margin:10px 0}
.map-row{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}
.map-curve{text-align:center;color:${BRAND_HEX.accent};font-size:14px;margin:2px 0 8px;opacity:.85}
.map-step{position:relative;text-align:center;page-break-inside:avoid}
.map-num{position:absolute;top:-2px;left:50%;transform:translateX(-50%);font-size:26px;font-weight:800;color:rgba(0,0,0,.05);line-height:1;pointer-events:none}
.map-icon{width:34px;height:34px;margin:0 auto 6px;border-radius:8px;border:1px solid #e8e8ea;background:#fafafa;display:flex;align-items:center;justify-content:center;font-size:15px}
.map-card{text-align:left;border:1px solid #e8e8ea;border-radius:8px;padding:8px;background:#fff;font-size:10px;min-height:72px}
.map-card strong{display:block;font-size:10px;color:#1a1a1a;margin-bottom:3px;line-height:1.25}
.map-card small{display:block;font-size:8px;text-transform:uppercase;letter-spacing:.05em;color:#888}
.map-card em{display:block;font-size:9px;color:${BRAND_HEX.accent};font-style:normal;margin:2px 0 4px}
.map-card ul{margin:0;padding:0;list-style:none;border-top:1px solid #eee;padding-top:4px}
.map-card li{font-size:8px;color:#555;margin-bottom:2px;display:flex;gap:3px;line-height:1.3}
`;

export function buildAutomationMapPrintHtml(steps: AutomationMapStep[]): string {
  const row1 = steps.slice(0, 4);
  const row2 = steps.slice(4, 8);
  const card = (s: AutomationMapStep) =>
    `<div class="map-step"><span class="map-num">${s.step}</span><div class="map-icon">${s.emoji}</div><div class="map-card"><strong>${escHtml(s.title)}</strong><small>Результат</small><em>${escHtml(s.result)}</em><ul>${s.items.map((i) => `<li><span>${i.emoji}</span> ${escHtml(i.text)}</li>`).join("")}</ul></div></div>`;
  return `<div class="map-wrap"><div class="map-row">${row1.map(card).join("")}</div><div class="map-curve">↓</div><div class="map-row">${row2.map(card).join("")}</div></div>`;
}

export function buildClientSummaryPageHtml(summary: ClientImprovementSummary): string {
  const stepsHtml = summary.steps
    .map(
      (s, i) =>
        `<div class="cs-step"><span class="cs-emoji">${s.emoji}</span><div><strong>${i + 1}. ${escHtml(s.title)}</strong><p>${escHtml(s.action)}</p></div></div>`
    )
    .join("");
  const winsHtml = summary.quickWins.map((w) => `<li>💡 ${escHtml(w)}</li>`).join("");
  return `<p class="cs-headline">${escHtml(summary.headline)}</p>
  <div class="cs-overview">${escHtml(summary.overview)}</div>
  <h3 class="cs-sub">Ключевые проблемы и точки роста</h3>
  ${stepsHtml}
  <div class="cs-box"><strong>⚡ Быстрые победы</strong><ul>${winsHtml}</ul></div>
  <div class="cs-outcome"><strong>📈 Прогнозируемый эффект</strong><p>${escHtml(summary.expectedOutcome)}</p></div>
  <p class="cs-next"><strong>Следующий шаг:</strong> ${escHtml(summary.callToAction)}</p>`;
}
