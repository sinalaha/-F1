import { BRAND_HEX } from "@/constants/brand";
import type { ReportData, ReportEditableDraft, ReportViewerPageId } from "./report-types";
import type { AutomationMapStep } from "./automation-map";
import { buildFinancialSectionHtml } from "./financial-html";
import { buildFinalAuditReportFillableHtml } from "./final-audit-report";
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

function noteField(id: string, label: string, value: string): string {
  return `<div class="field">
    <label for="${id}">${label}</label>
    <div id="${id}" class="editable" contenteditable="true" data-field="${id}">${value ? esc(value) : "<br>"}</div>
  </div>`;
}

function pageShell(title: string, body: string, noteId: ReportViewerPageId, draft: ReportEditableDraft): string {
  const note = draft.sectionNotes[noteId] ?? "";
  return `<div class="page slide">
    <h2>${esc(title)}</h2>
    ${body}
    ${note ? noteField(`note-${noteId}`, "Дополнения", note) : ""}
    <footer>Подготовлено AI Delivery · ai-delivery.shop · Конфиденциально</footer>
  </div>`;
}

function automationMapHtml(steps: AutomationMapStep[]): string {
  const row1 = steps.slice(0, 4);
  const row2 = steps.slice(4, 8);
  const card = (s: AutomationMapStep) =>
    `<div class="map-step"><span class="map-num">${s.step}</span><div class="map-icon">${s.emoji}</div><div class="map-card"><strong>${esc(s.title)}</strong><small>Результат</small><em>${esc(s.result)}</em><ul>${s.items.map((i) => `<li><span>${i.emoji}</span> ${esc(i.text)}</li>`).join("")}</ul></div></div>`;
  return `<div class="map-wrap"><div class="map-row">${row1.map(card).join("")}</div><div class="map-curve">↓</div><div class="map-row">${row2.map(card).join("")}</div></div>`;
}

function clientSummaryHtml(data: ReportData, draft: ReportEditableDraft): string {
  const cs = data.clientSummary;
  const overview = draft.executiveSummary || cs.overview;
  const stepsHtml = cs.steps
    .map(
      (s, i) =>
        `<div class="cs-step"><span class="cs-emoji">${s.emoji}</span><div><strong>${i + 1}. ${esc(s.title)}</strong><p>${esc(s.action)}</p></div></div>`
    )
    .join("");
  const winsHtml = cs.quickWins.map((w) => `<li>💡 ${esc(w)}</li>`).join("");
  return `<p class="cs-headline">${esc(cs.headline)}</p>
  <div class="cs-overview">${esc(overview)}</div>
  <h3 class="cs-sub">Что делать для улучшения бизнеса</h3>
  ${stepsHtml}
  <div class="cs-box"><strong>⚡ Быстрые победы</strong><ul>${winsHtml}</ul></div>
  <div class="cs-outcome"><strong>📈 Ожидаемый результат</strong><p>${esc(cs.expectedOutcome)}</p></div>
  <div class="cs-cta">${esc(cs.callToAction)}</div>`;
}

function clientSummaryPageHtml(data: ReportData, draft: ReportEditableDraft): string {
  const note = draft.sectionNotes["client-summary"] ?? "";
  return `<div class="page slide">
    <h2>Резюме для клиента</h2>
    ${clientSummaryHtml(data, draft)}
    ${note ? noteField("note-client-summary", "Дополнения", note) : ""}
    <div class="final-report-print">
      <h2 class="final-report-title">Итоговый отчёт о проделанной работе</h2>
      ${buildFinalAuditReportFillableHtml(data)}
    </div>
    <footer>Подготовлено AI Delivery · ai-delivery.shop · Конфиденциально</footer>
  </div>`;
}

export function generateFillableReportHtml(data: ReportData, draft: ReportEditableDraft): string {
  const scoreColor = getScoreColor(data.globalScore);
  const scoreLabel = getScoreLabel(data.globalScore);
  const p1 = data.findings.filter((f) => f.priority === "p1");
  const p2 = data.findings.filter((f) => f.priority === "p2");
  const summary = draft.executiveSummary || data.aiSummary?.global_summary || "";

  const blocksHtml = data.blocks
    .map(
      (b) =>
        `<div class="row"><span>${esc(b.title)}</span><div class="bar"><i style="width:${b.score}%;background:${getScoreColor(b.score)}"></i></div><b style="color:${getScoreColor(b.score)}">${b.score}</b></div>`
    )
    .join("");

  const p1Html = p1.length
    ? p1
        .map(
          (f) =>
            `<article class="finding p1"><strong>${esc(f.title)}</strong>${f.description ? `<p>${esc(f.description)}</p>` : ""}${f.recommendedActions.length ? `<ul>${f.recommendedActions.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}</article>`
        )
        .join("")
    : `<p class="muted">Критических находок не выявлено — добавьте описание ниже.</p>`;

  const p2Html = p2.length
    ? p2.map((f) => `<article class="finding p2"><strong>${esc(f.title)}</strong>${f.description ? `<p>${esc(f.description)}</p>` : ""}</article>`).join("")
    : `<p class="muted">Добавьте важные находки в комментарий ниже.</p>`;

  const fin = data.financial;
  const financialHtml = fin
    ? buildFinancialSectionHtml(fin)
    : noteField("financial-notes", "Финансовые показатели (заполните вручную)", draft.financialNotes);

  const roadmapHtml = data.roadmap
    .map(
      (step) =>
        `<div class="road"><span class="num">${step.phase}</span><div><strong>${esc(step.title)}</strong> <em>${esc(step.duration)}</em><ul>${step.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div></div>`
    )
    .join("");

  const actionsHtml = (data.aiSummary?.priority_actions ?? [])
    .map((a) => `<div class="action"><span class="tag ${a.priority}">${a.priority.toUpperCase()}</span><div><strong>${esc(a.title)}</strong><p>${esc(a.rationale)}</p></div></div>`)
    .join("");

  const extraActions = noteField("additional-actions", "Дополнительные действия (заполните сами)", draft.additionalActions);

  return `<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Аудит — ${esc(draft.companyName)}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#030308;color:#fff;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.toolbar{position:fixed;top:0;left:0;right:0;z-index:100;display:flex;gap:8px;padding:12px 16px;background:rgba(3,3,8,.92);border-bottom:1px solid rgba(255,255,255,.1);backdrop-filter:blur(8px);flex-wrap:wrap}
.toolbar button{padding:8px 16px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;border:none}
.btn-primary{background:${BRAND_HEX.accent};color:#fff}
.btn-ghost{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.15)}
.hint{font-size:12px;color:rgba(255,255,255,.45);align-self:center;margin-left:auto}
.page{padding:48px 44px;page-break-after:always;page-break-inside:avoid;background:linear-gradient(145deg,#050508 0%,#1a0a3e 45%,#0a1a3a 100%);position:relative}
.page:last-child{page-break-after:auto}
.page::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 30% 20%,rgba(139,92,246,.12),transparent 50%),radial-gradient(ellipse at 70% 80%,rgba(59,130,246,.1),transparent 50%);pointer-events:none}
.page>*{position:relative;z-index:1}
.cover{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.cover .brand{font-size:13px;letter-spacing:.25em;text-transform:uppercase;margin-bottom:36px}
.cover .brand b{color:${BRAND_HEX.accent}}
.cover h1{font-size:32px;margin:12px 0}
.cover .line{width:56px;height:3px;background:${BRAND_HEX.accent};border-radius:2px;margin:24px auto;box-shadow:0 0 12px rgba(139,92,246,.6)}
h2{font-size:18px;font-weight:600;margin-bottom:16px;padding-bottom:8px;border-bottom:2px solid ${BRAND_HEX.accent};color:#fff}
.editable-input,.editable{min-height:1.4em;padding:8px 12px;border-radius:8px;border:1px dashed rgba(139,92,246,.45);background:rgba(255,255,255,.04);color:#fff;outline:none;margin:4px 0}
.editable{min-height:72px;white-space:pre-wrap}
.editable:focus,.editable-input:focus{border-color:${BRAND_HEX.accent};box-shadow:0 0 0 2px rgba(139,92,246,.25)}
.editable-input{font-size:18px;text-align:center;width:100%;max-width:420px}
.field{margin-top:20px}
.field label{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(255,255,255,.4);margin-bottom:6px}
.score-box{text-align:center;margin:20px 0}
.ring{width:120px;height:120px;border-radius:50%;border:5px solid ${scoreColor};display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto 10px}
.ring b{font-size:36px;color:${scoreColor};font-family:ui-monospace,monospace}
.label{color:${scoreColor};font-weight:600}
.row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.row span{flex:1;font-size:13px;color:rgba(255,255,255,.8)}
.bar{flex:0 0 100px;height:4px;background:rgba(255,255,255,.1);border-radius:2px;overflow:hidden}
.bar i{display:block;height:100%}
.finding{margin:0 0 10px;padding:12px;border-left:3px solid;border-radius:0 8px 8px 0;background:rgba(255,255,255,.04)}
.finding.p1{border-color:#FF4444}.finding.p2{border-color:#FFB800}
.finding p,.finding ul{font-size:12px;color:rgba(255,255,255,.55);margin-top:6px}
.finding ul{margin-left:16px}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
.card{border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:12px;background:rgba(255,255,255,.04)}
.card small{display:block;font-size:11px;color:rgba(255,255,255,.4);margin-bottom:4px}
.card strong{font-size:17px;font-family:ui-monospace,monospace}
.loss{color:#FF4444}.gain{color:#00D084}
.road{display:flex;gap:12px;margin-bottom:12px;padding:10px;border:1px solid rgba(255,255,255,.08);border-radius:8px;background:rgba(255,255,255,.03)}
.road .num{width:28px;height:28px;border-radius:50%;background:${BRAND_HEX.accent};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0}
.road em{font-size:11px;color:rgba(255,255,255,.4);font-style:normal}
.road ul{margin:6px 0 0 16px;font-size:12px;color:rgba(255,255,255,.55)}
.action{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.06)}
.action p{font-size:12px;color:rgba(255,255,255,.5);margin-top:2px}
.tag{font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;height:fit-content}
.tag.p1{background:rgba(255,68,68,.15);color:#FF4444}.tag.p2{background:rgba(255,184,0,.15);color:#FFB800}
.muted{font-size:13px;color:rgba(255,255,255,.45)}
.map-wrap{margin:12px 0}
.map-row{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:12px}
.map-curve{text-align:right;padding-right:8%;color:${BRAND_HEX.accent};font-size:18px;margin:-4px 0 8px;opacity:.7}
.map-step{position:relative;text-align:center}
.map-num{position:absolute;top:-4px;left:50%;transform:translateX(-50%);font-size:42px;font-weight:800;color:rgba(255,255,255,.05);line-height:1;pointer-events:none}
.map-icon{width:44px;height:44px;margin:0 auto 8px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 14px rgba(139,92,246,.25)}
.map-card{text-align:left;border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:10px;background:rgba(255,255,255,.04);font-size:11px}
.map-card strong{display:block;font-size:11px;color:#fff;margin-bottom:4px;line-height:1.3}
.map-card small{display:block;font-size:9px;text-transform:uppercase;letter-spacing:.06em;color:rgba(255,255,255,.35)}
.map-card em{display:block;font-size:10px;color:${BRAND_HEX.accent};font-style:normal;margin:2px 0 6px}
.map-card ul{margin:0;padding:0;list-style:none;border-top:1px solid rgba(255,255,255,.08);padding-top:6px}
.map-card li{font-size:9px;color:rgba(255,255,255,.55);margin-bottom:3px;display:flex;gap:4px;line-height:1.35}
.cs-headline{font-size:16px;font-weight:700;color:#fff;margin-bottom:12px;line-height:1.35}
.cs-overview{padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);font-size:13px;color:rgba(255,255,255,.7);margin-bottom:16px;line-height:1.55;white-space:pre-wrap}
.cs-sub{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(255,255,255,.4);margin:16px 0 10px}
.cs-step{display:flex;gap:10px;padding:10px;margin-bottom:8px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:rgba(255,255,255,.03)}
.cs-emoji{font-size:18px;flex-shrink:0}
.cs-step strong{display:block;font-size:13px;color:#fff}
.cs-step p{font-size:11px;color:rgba(255,255,255,.55);margin-top:3px}
.cs-box,.cs-outcome{padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);margin-bottom:12px;font-size:12px}
.cs-box ul,.cs-outcome p{margin-top:8px;color:rgba(255,255,255,.6);font-size:11px}
.cs-box li{margin-bottom:4px}
.cs-outcome{border-color:rgba(0,208,132,.25);background:rgba(0,208,132,.06)}
.cs-cta{padding:16px;border-radius:10px;border:1px solid rgba(139,92,246,.35);background:rgba(139,92,246,.12);text-align:center;font-size:13px;color:rgba(255,255,255,.85);box-shadow:0 0 20px rgba(139,92,246,.15)}
.far-intro{padding:14px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);font-size:13px;color:rgba(255,255,255,.75);margin-bottom:18px;line-height:1.55}
.far-section{margin-bottom:16px;padding:14px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:rgba(255,255,255,.03)}
.far-section h3{font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:rgba(255,255,255,.45);margin-bottom:10px}
.far-section ul{margin:0 0 0 18px;font-size:12px;color:rgba(255,255,255,.65)}
.far-section li{margin-bottom:6px;line-height:1.45}
.far-conclusion{margin-top:18px;padding:16px;border-radius:10px;border:1px solid rgba(139,92,246,.35);background:rgba(139,92,246,.1);font-size:13px;color:rgba(255,255,255,.85)}
.far-conclusion strong{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:${BRAND_HEX.accent};margin-bottom:8px}
.far-conclusion p{line-height:1.55;margin:0}
.final-report-print{margin-top:28px;padding-top:24px;border-top:1px solid rgba(255,255,255,.12);page-break-inside:avoid}
.final-report-title{font-size:16px;font-weight:600;margin-bottom:16px;padding-bottom:8px;border-bottom:2px solid ${BRAND_HEX.accent};color:#fff}
footer{text-align:center;font-size:10px;color:rgba(255,255,255,.3);border-top:1px solid rgba(255,255,255,.08);padding-top:12px;margin-top:28px}
body{padding-top:56px}
${REPORT_PRINT_CSS}
@media print{
  .page{background:#fff!important;color:#1a1a1a!important}
  .page::before{display:none!important}
  .cover h1,.cover .brand,.row span,h2,.card strong{color:inherit}
}
@page{margin:10mm}
</style></head><body>
<div class="toolbar no-print report-chrome">
  <button class="btn-primary" onclick="window.print()">Печать</button>
  <button class="btn-ghost" onclick="saveLocal()">Сохранить черновик</button>
  <button class="btn-ghost" onclick="loadLocal()">Загрузить черновик</button>
</div>

<div class="page cover slide">
  <div class="brand"><b>AI</b> DELIVERY</div>
  <h1>Аудит эффективности бизнеса</h1>
  <input class="editable-input" data-field="companyName" value="${esc(draft.companyName)}" placeholder="Название компании" />
  <div class="line"></div>
  <input class="editable-input" data-field="contactName" value="${esc(draft.contactName)}" placeholder="Контактное лицо" style="font-size:14px;margin-top:8px" />
  <input class="editable-input" data-field="date" value="${esc(draft.date)}" placeholder="Дата" style="font-size:13px;margin-top:8px;max-width:200px" />
    ${draft.sectionNotes.cover ? noteField("note-cover", "Примечание к обложке", draft.sectionNotes.cover) : ""}
  <footer>Подготовлено AI Delivery · ai-delivery.shop · Конфиденциально</footer>
</div>

${pageShell(
  "Общий балл эффективности",
  `<div class="score-box"><div class="ring"><b>${data.globalScore}</b><small style="color:rgba(255,255,255,.4)">из 100</small></div><div class="label">${scoreLabel}</div></div>
  ${noteField("executiveSummary", "Резюме аудита (редактируемое)", summary)}`,
  "score",
  draft
)}

${pageShell("Оценки по направлениям", blocksHtml, "blocks", draft)}
${pageShell("Критические находки (P1)", p1Html, "findings-critical", draft)}
${pageShell("Важные находки (P2)", p2Html, "findings-important", draft)}
${pageShell("Финансовый эффект", financialHtml, "financial", draft)}
${pageShell("Дорожная карта автоматизации", roadmapHtml, "roadmap", draft)}
${pageShell("Карта автоматизации", automationMapHtml(data.automationMap), "automation-map", draft)}
${pageShell("Приоритетные действия", `${actionsHtml || '<p class="muted">Добавьте действия ниже.</p>'}${extraActions}`, "actions", draft)}
${clientSummaryPageHtml(data, draft)}

<script>
function collectDraft(){
  const d={sectionNotes:{}};
  document.querySelectorAll('[data-field]').forEach(el=>{
    const k=el.getAttribute('data-field');
    const v=el.tagName==='INPUT'?el.value:(el.innerText||'').trim();
    if(k.startsWith('note-')) d.sectionNotes[k.replace('note-','')]=v;
    else if(k==='executiveSummary') d.executiveSummary=v;
    else if(k==='additional-actions') d.additionalActions=v;
    else if(k==='financial-notes') d.financialNotes=v;
    else d[k]=v;
  });
  return d;
}
function saveLocal(){
  localStorage.setItem('audit-report-fillable',JSON.stringify(collectDraft()));
  alert('Сохранено в этом браузере');
}
function loadLocal(){
  const raw=localStorage.getItem('audit-report-fillable');
  if(!raw){alert('Нет сохранённых правок');return;}
  const d=JSON.parse(raw);
  document.querySelectorAll('[data-field]').forEach(el=>{
    const k=el.getAttribute('data-field');
    let v='';
    if(k.startsWith('note-')) v=(d.sectionNotes||{})[k.replace('note-','')]||'';
    else if(k==='additional-actions') v=d.additionalActions||'';
    else if(k==='financial-notes') v=d.financialNotes||'';
    else v=d[k]||'';
    if(el.tagName==='INPUT') el.value=v; else el.innerText=v;
  });
}
</script>
</body></html>`;
}

export function downloadReportHtml(html: string, filename: string): void {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[^\w\u0400-\u04FF.-]+/gi, "_").slice(0, 60) || "audit-report";
}
