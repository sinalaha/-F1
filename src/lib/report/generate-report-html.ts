import { BRAND_HEX } from "@/constants/brand";
import type { ReportData } from "./report-types";
import { buildFinancialSectionHtml } from "./financial-html";
import { buildFinalAuditReportPrintHtml } from "./final-audit-report";
import { REPORT_PRINT_CSS } from "./print-styles";
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getScoreColor(score: number): string {
  if (score < 40) return "#FF4444";
  if (score < 60) return "#FFB800";
  if (score < 80) return "#FF8C00";
  return "#00D084";
}

function getScoreLabel(score: number): string {
  if (score < 40) return "Критический";
  if (score < 60) return "Низкая эффективность";
  if (score < 80) return "Средний уровень";
  return "Высокая зрелость";
}

function formatCurrency(v: number): string {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(v);
}

function findingBlock(
  f: ReportData["findings"][0],
  accent: string
): string {
  const actions =
    f.recommendedActions.length > 0
      ? `<ul class="actions">${f.recommendedActions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`
      : "";
  const impact = f.impactMoney
    ? `<span class="impact">~${formatCurrency(f.impactMoney)}</span>`
    : "";
  const desc = f.description ? `<p class="desc">${esc(f.description)}</p>` : "";
  return `<article class="finding" style="border-left-color:${accent}">
    <div class="finding-head"><strong>${esc(f.title)}</strong>${impact}</div>
    ${desc}
    ${actions}
  </article>`;
}

export function generateReportHtml(data: ReportData): string {
  const scoreColor = getScoreColor(data.globalScore);
  const scoreLabel = getScoreLabel(data.globalScore);
  const p1 = data.findings.filter((f) => f.priority === "p1");
  const p2 = data.findings.filter((f) => f.priority === "p2");
  const p3 = data.findings.filter((f) => f.priority === "p3");

  const blocksHtml = data.blocks
    .map(
      (b) => `<div class="row"><span>${esc(b.title)}</span><div class="bar"><i style="width:${b.score}%;background:${getScoreColor(b.score)}"></i></div><b style="color:${getScoreColor(b.score)}">${b.score}</b></div>`
    )
    .join("");

  const fin = data.financial;
  const financialHtml = fin
    ? buildFinancialSectionHtml(fin)
    : `<p class="note">Финансовая модель будет доступна после заполнения данных аудита.</p>`;

  const auditSummaryHtml = buildFinalAuditReportPrintHtml(data);
  const roadmapHtml = data.roadmap
    .map(
      (step) => `<div class="road-step">
        <div class="road-num">${step.phase}</div>
        <div><div class="road-title">${esc(step.title)} <span>${esc(step.duration)}</span></div>
        <ul>${step.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>
      </div>`
    )
    .join("");

  const actionsHtml = (data.aiSummary?.priority_actions ?? [])
    .map(
      (a) => `<div class="action"><span class="tag ${a.priority}">${a.priority.toUpperCase()}</span><div><strong>${esc(a.title)}</strong><p>${esc(a.rationale)}</p></div></div>`
    )
    .join("");

  const problemsHtml = (data.aiSummary?.top_problems ?? [])
    .map((p) => `<li>${esc(p)}</li>`)
    .join("");

  const footer = `<footer>Подготовлено AI Delivery · ai-delivery.shop · Конфиденциально</footer>`;

  return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Аудит — ${esc(data.companyName)}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#1a1a1a;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{padding:40px 44px;page-break-after:always;page-break-inside:avoid}
.page:last-child{page-break-after:auto}
.cover{background:linear-gradient(145deg,#050505,#120f1a);color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.cover h1{font-size:34px;margin:12px 0}
.cover .sub{font-size:18px;opacity:.75}
.cover .meta{margin-top:40px;font-size:12px;opacity:.45}
.cover .brand{font-size:13px;letter-spacing:.25em;text-transform:uppercase;margin-bottom:36px}
.cover .brand b{color:${BRAND_HEX.accent}}
.cover .line{width:56px;height:3px;background:${BRAND_HEX.accent};border-radius:2px;margin:28px auto 0}
h2{font-size:18px;font-weight:600;margin-bottom:16px;padding-bottom:8px;border-bottom:2px solid ${BRAND_HEX.accent}}
.score-box{text-align:center;margin:24px 0}
.ring{width:128px;height:128px;border-radius:50%;border:5px solid ${scoreColor};display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto 12px}
.ring b{font-size:38px;color:${scoreColor};font-family:ui-monospace,monospace}
.ring small{font-size:11px;color:#999}
.label{color:${scoreColor};font-weight:600}
.summary{margin-top:20px;font-size:13px;color:#444;white-space:pre-line}
.row{display:flex;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #eee}
.row span{flex:1;font-size:13px}
.bar{flex:0 0 100px;height:4px;background:#f0f0f2;border-radius:2px;overflow:hidden}
.bar i{display:block;height:100%}
.row b{min-width:28px;text-align:right;font-family:ui-monospace,monospace}
.finding{margin:0 0 12px;padding:12px 14px;background:#fafafa;border-left:3px solid;border-radius:0 6px 6px 0}
.finding-head{display:flex;justify-content:space-between;gap:8px;font-size:14px}
.impact{font-size:11px;color:#FF4444;background:#FF44440d;padding:2px 8px;border-radius:10px;white-space:nowrap}
.desc{font-size:12px;color:#666;margin:6px 0}
.actions{margin:6px 0 0 16px;font-size:12px;color:#555}
.actions li{margin:3px 0}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}
.card{border:1px solid #e8e8ea;border-radius:8px;padding:14px}
.card small{display:block;font-size:11px;color:#888;margin-bottom:4px}
.card strong{font-size:18px;font-family:ui-monospace,monospace}
.loss strong{color:#FF4444}.gain strong{color:#00D084}
.note{font-size:13px;color:#555;margin-top:8px}
.road-step{display:flex;gap:12px;margin-bottom:14px;align-items:flex-start}
.road-num{width:28px;height:28px;border-radius:50%;background:${BRAND_HEX.accent};color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0}
.road-title{font-weight:600;font-size:14px;margin-bottom:4px}
.road-title span{font-weight:400;color:#888;font-size:12px;margin-left:6px}
.road-step ul{margin:0 0 0 16px;font-size:12px;color:#555}
.action{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #f0f0f2}
.action p{font-size:12px;color:#666;margin-top:2px}
.tag{font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;align-self:flex-start}
.tag.p1{background:#FF44441a;color:#FF4444}.tag.p2{background:#FFB8001a;color:#c90}.tag.p3{background:#8882;color:#666}
.cs-headline{font-size:16px;font-weight:700;margin-bottom:12px;color:#1a1a1a}
.cs-overview{font-size:13px;color:#444;margin-bottom:16px;white-space:pre-line;line-height:1.6}
.cs-sub{font-size:14px;font-weight:600;margin:16px 0 10px;color:#333}
.cs-step{display:flex;gap:10px;margin-bottom:10px;padding:10px;background:#fafafa;border-radius:6px}
.cs-emoji{font-size:18px;flex-shrink:0}
.cs-step p{font-size:12px;color:#666;margin-top:2px}
.cs-box,.cs-outcome{margin:12px 0;padding:12px;background:#f8f8fa;border-radius:6px;font-size:13px}
.cs-box ul,.cs-outcome p{margin:6px 0 0 16px;font-size:12px;color:#555}
.cs-cta{margin-top:16px;padding:12px;background:${BRAND_HEX.accent}0d;border-left:3px solid ${BRAND_HEX.accent};font-size:13px;color:#333}
.far-intro{font-size:13px;color:#444;margin-bottom:16px;padding:12px;background:#fafafa;border-radius:6px;line-height:1.6}
.far-section{margin-bottom:14px;padding:12px;background:#fafafa;border-radius:6px}
.far-section h3{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#888;margin-bottom:8px}
.far-section ul{margin:0 0 0 18px;font-size:12px;color:#555}
.far-section li{margin-bottom:5px;line-height:1.45}
.far-conclusion{margin-top:16px;padding:14px;background:${BRAND_HEX.accent}0d;border-left:3px solid ${BRAND_HEX.accent};font-size:13px;color:#333}
.far-conclusion strong{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:${BRAND_HEX.accent};margin-bottom:6px}
.far-conclusion p{line-height:1.55;margin:0}
.cta-page{background:linear-gradient(145deg,#050505,#120f1a);color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.cta-page h2{color:#fff;border-color:${BRAND_HEX.accent}}
.cta-page p{max-width:480px;opacity:.75;margin:12px auto}
.cta-btn{display:inline-block;margin-top:28px;padding:12px 32px;background:${BRAND_HEX.accent};color:#fff;border-radius:8px;font-weight:700}
footer{text-align:center;font-size:10px;color:#999;border-top:1px solid #e8e8ea;padding-top:10px;margin-top:32px}
.print-btn{position:fixed;top:16px;right:16px;padding:10px 22px;background:${BRAND_HEX.accent};color:#fff;border:0;border-radius:8px;font-weight:700;cursor:pointer;z-index:99}
${REPORT_PRINT_CSS}
@page{margin:12mm}
</style></head><body>

<div class="page cover">
  <div class="brand"><b>AI</b> DELIVERY</div>
  <h1>Аудит эффективности бизнеса</h1>
  <div class="sub">${esc(data.companyName)}</div>
  <div class="line"></div>
  <div class="meta">${data.contactName ? `${esc(data.contactName)} · ` : ""}${esc(data.date)}</div>
</div>

<div class="page">
  <h2>Общий балл эффективности</h2>
  <div class="score-box">
    <div class="ring"><b>${data.globalScore}</b><small>из 100</small></div>
    <div class="label">${scoreLabel}</div>
  </div>
  ${data.aiSummary?.global_summary ? `<div class="summary"><h2>Резюме аудита</h2>${esc(data.aiSummary.global_summary)}</div>` : ""}
  ${problemsHtml ? `<h2 style="margin-top:20px">Ключевые проблемы</h2><ul class="actions">${problemsHtml}</ul>` : ""}
  ${footer}
</div>

<div class="page">
  <h2>Оценки по направлениям</h2>
  ${blocksHtml}
  ${footer}
</div>

<div class="page">
  <h2>Критические находки (P1)</h2>
  ${p1.length ? p1.map((f) => findingBlock(f, "#FF4444")).join("") : "<p class=\"note\">Критических находок не выявлено. Рекомендуем завершить аудит и пересчитать оценки.</p>"}
  ${footer}
</div>

${p2.length ? `<div class="page"><h2>Важные находки (P2)</h2>${p2.map((f) => findingBlock(f, "#FFB800")).join("")}${footer}</div>` : ""}

${p3.length ? `<div class="page"><h2>Рекомендации (P3)</h2>${p3.map((f) => findingBlock(f, "#888")).join("")}${footer}</div>` : ""}

<div class="page">
  <h2>Финансовый эффект</h2>
  ${financialHtml}
  ${footer}
</div>

<div class="page">
  <h2>Дорожная карта автоматизации</h2>
  ${roadmapHtml}
  ${footer}
</div>

${actionsHtml ? `<div class="page"><h2>Приоритетные действия</h2>${actionsHtml}${footer}</div>` : ""}

<div class="page">
  <h2>Итоговый отчёт о проделанной работе</h2>
  ${auditSummaryHtml}
  ${footer}
</div>

<div class="page cta-page">
  <div class="brand"><b>AI</b> DELIVERY</div>
  <h2>Следующий шаг: внедрение</h2>
  <p>${esc(data.aiSummary?.sales_transition || "Мы выявили потери и сформировали план автоматизации. Свяжитесь с нами для обсуждения внедрения.")}</p>
  <div class="cta-btn">Обсудить внедрение →</div>
  <p style="margin-top:20px;font-size:11px;opacity:.35">ai-delivery.shop</p>
</div>
</body></html>`;
}
