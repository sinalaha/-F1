import { getLossBreakdown } from "@/lib/calculator/loss-periods";
import type { ReportData, ReportBlock } from "./report-types";

export interface FinalAuditReportSection {
  heading: string;
  items: string[];
}

export interface FinalAuditReport {
  intro: string;
  sections: FinalAuditReportSection[];
  conclusion: string;
}

function scoreLabel(score: number): string {
  if (score < 40) return "критический";
  if (score < 60) return "низкий";
  if (score < 80) return "средний";
  return "высокий";
}

function weakestBlockTitles(blocks: ReportBlock[], limit = 3): string[] {
  return [...blocks]
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((b) => `${b.title} (${b.score}/100)`);
}

export function buildFinalAuditReport(data: ReportData): FinalAuditReport {
  const p1 = data.findings.filter((f) => f.priority === "p1");
  const p2 = data.findings.filter((f) => f.priority === "p2");
  const p3 = data.findings.filter((f) => f.priority === "p3");
  const weak = weakestBlockTitles(data.blocks);
  const fin = data.financial;
  const ai = data.aiSummary;

  const workItems = [
    `Проведён комплексный аудит эффективности бизнеса компании «${data.companyName}» (${data.date}).`,
    `Оценено ${data.blocks.length} направлений бизнеса по шкале 0–100.`,
    `Выявлено ${data.findings.length} находок: ${p1.length} критических (P1), ${p2.length} важных (P2), ${p3.length} рекомендаций (P3).`,
    fin
      ? "Построена финансовая модель потерь и потенциальной экономии от автоматизации."
      : "Финансовая модель подготовлена на основе доступных данных аудита.",
    `Сформирована дорожная карта автоматизации (${data.roadmap.length} этапа).`,
    `Подготовлена карта автоматизации (${data.automationMap.length} шагов внедрения).`,
    ai
      ? "Выполнен AI-анализ: сформированы выводы, приоритеты и точки автоматизации."
      : "Подготовлены рекомендации на основе правил аудита и выявленных находок.",
  ];

  const resultItems: string[] = [
    `Общий балл эффективности: ${data.globalScore}/100 (${scoreLabel(data.globalScore)} уровень).`,
  ];

  if (weak.length) {
    resultItems.push(`Наиболее уязвимые направления: ${weak.join("; ")}.`);
  }

  if (p1.length) {
    resultItems.push(`Критические зоны: ${p1.slice(0, 3).map((f) => f.title).join("; ")}${p1.length > 3 ? " и др." : ""}.`);
  }

  if (ai?.top_problems?.length) {
    resultItems.push(`Ключевые проблемы: ${ai.top_problems.slice(0, 3).join("; ")}.`);
  }

  if (fin) {
    const loss = getLossBreakdown(fin.cost_of_inaction_year);
    resultItems.push(
      `Оценённые потери: ~${Math.round(loss.daily).toLocaleString("ru-RU")} ₽/день, ~${Math.round(loss.monthly).toLocaleString("ru-RU")} ₽/мес., ~${Math.round(loss.yearly).toLocaleString("ru-RU")} ₽/год.`,
      `Потенциальная экономия от автоматизации: ~${Math.round(fin.automation_saving_base).toLocaleString("ru-RU")} ₽ за период, ROI ${Math.round(fin.roi * 100)}%, окупаемость ~${fin.payback_months.toFixed(1)} мес.`
    );
  }

  if (ai?.priority_actions?.length) {
    resultItems.push(
      `Приоритетные действия: ${ai.priority_actions.slice(0, 3).map((a) => a.title).join("; ")}.`
    );
  }

  const intro =
    ai?.global_summary?.split("\n")[0]?.trim() ||
    `По результатам аудита компании «${data.companyName}» зафиксирован балл ${data.globalScore}/100. Ниже — сводка проделанной работы и ключевые выводы для принятия решений.`;

  let conclusion =
    data.clientSummary.callToAction ||
    "Рекомендуем перейти к поэтапному внедрению автоматизации по подготовленной дорожной карте.";

  if (fin && data.globalScore < 60) {
    conclusion = `Аудит подтверждает существенные потери и неиспользованный потенциал автоматизации. Без изменений бизнес теряет ~${Math.round(getLossBreakdown(fin.cost_of_inaction_year).monthly).toLocaleString("ru-RU")} ₽ ежемесячно. ${conclusion}`;
  } else if (data.globalScore >= 80) {
    conclusion = `Бизнес демонстрирует зрелые процессы (${data.globalScore}/100). Следующий шаг — масштабирование лучших практик и усиление контроля KPI. ${conclusion}`;
  }

  return {
    intro,
    sections: [
      { heading: "Выполненные работы", items: workItems },
      { heading: "Ключевые результаты аудита", items: resultItems },
    ],
    conclusion,
  };
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** HTML для печати (светлая тема) */
export function buildFinalAuditReportPrintHtml(data: ReportData): string {
  const report = buildFinalAuditReport(data);
  const sectionsHtml = report.sections
    .map(
      (s) =>
        `<div class="far-section"><h3>${esc(s.heading)}</h3><ul>${s.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`
    )
    .join("");
  return `<p class="far-intro">${esc(report.intro)}</p>${sectionsHtml}<div class="far-conclusion"><strong>Итоговый вывод</strong><p>${esc(report.conclusion)}</p></div>`;
}

/** HTML для fillable-отчёта (тёмная тема) */
export function buildFinalAuditReportFillableHtml(data: ReportData): string {
  const report = buildFinalAuditReport(data);
  const sectionsHtml = report.sections
    .map(
      (s) =>
        `<div class="far-section"><h3>${esc(s.heading)}</h3><ul>${s.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`
    )
    .join("");
  return `<p class="far-intro">${esc(report.intro)}</p>${sectionsHtml}<div class="far-conclusion"><strong>Итоговый вывод</strong><p>${esc(report.conclusion)}</p></div>`;
}

export function buildFinalAuditReportSections(data: ReportData): FinalAuditReport {
  return buildFinalAuditReport(data);
}
