import { getLossBreakdown } from "@/lib/calculator/loss-periods";
import { annualizeAutomationSaving } from "@/lib/calculator/engine";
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
  const fin = data.financial;
  const ai = data.aiSummary;
  const weak = weakestBlockTitles(data.blocks);

  const moneyLossItems: string[] = [];
  if (fin) {
    const loss = getLossBreakdown(fin.cost_of_inaction_year);
    const yearlySaving = annualizeAutomationSaving(
      fin.automation_saving_base,
      fin.months_in_period
    );
    moneyLossItems.push(
      `Где теряются деньги: заявки, ручной труд, ошибки, время собственника, отчётность.`,
      `Сколько теряется: ~${Math.round(loss.monthly).toLocaleString("ru-RU")} ₽ в месяц (~${Math.round(loss.yearly).toLocaleString("ru-RU")} ₽ в год).`,
      `Потенциал экономии при автоматизации: ~${Math.round(yearlySaving).toLocaleString("ru-RU")} ₽ в год.`
    );
  }

  const fixItems: string[] = [];
  if (p1.length) {
    fixItems.push(
      ...p1.slice(0, 4).map(
        (f) =>
          `${f.title}${f.impactMoney ? ` — оценка потерь ~${Math.round(f.impactMoney).toLocaleString("ru-RU")} ₽` : ""}`
      )
    );
  } else if (ai?.top_problems?.length) {
    fixItems.push(...ai.top_problems.slice(0, 4));
  } else {
    fixItems.push("Устранить узкие места в направлениях с наименьшим баллом (см. оценки по блокам).");
  }

  const effectItems =
    ai?.priority_actions?.slice(0, 4).map((a) => `${a.title}: ${a.rationale}`) ?? [
      "Сократить потери на заявках и ручных операциях.",
      "Повысить прозрачность процессов и контроль KPI.",
    ];

  const intro =
    ai?.global_summary?.split("\n")[0]?.trim() ||
    `Аудит «${data.companyName}»: общий балл ${data.globalScore}/100 (${scoreLabel(data.globalScore)} уровень). Ниже — где бизнес теряет деньги, что исправить в первую очередь и какой эффект ожидать.`;

  let conclusion =
    data.clientSummary.callToAction ||
    "Следующий шаг — запустить внедрение по дорожной карте: от критичных зон к масштабированию автоматизации.";

  if (fin && data.globalScore < 60) {
    const monthly = getLossBreakdown(fin.cost_of_inaction_year).monthly;
    conclusion = `Без изменений бизнес теряет ~${Math.round(monthly).toLocaleString("ru-RU")} ₽ ежемесячно. ${conclusion}`;
  }

  return {
    intro,
    sections: [
      {
        heading: "Где и сколько теряются деньги",
        items: moneyLossItems.length
          ? moneyLossItems
          : ["Заполните финансовую модель в аудите для расчёта потерь в рублях."],
      },
      {
        heading: "Почему это происходит",
        items: weak.length
          ? [
              `Слабые направления: ${weak.join("; ")}.`,
              ...(ai?.top_problems?.slice(0, 2).map((p) => `Причина: ${p}`) ?? []),
            ]
          : ["См. критические и важные находки в основной части отчёта."],
      },
      {
        heading: "Что исправить в первую очередь",
        items: fixItems,
      },
      {
        heading: "Ожидаемый эффект",
        items: effectItems,
      },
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

export function buildFinalAuditReportPrintHtml(data: ReportData): string {
  const report = buildFinalAuditReport(data);
  const sectionsHtml = report.sections
    .map(
      (s) =>
        `<div class="far-section"><h3>${esc(s.heading)}</h3><ul>${s.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>`
    )
    .join("");
  return `<p class="far-intro">${esc(report.intro)}</p>${sectionsHtml}<div class="far-conclusion"><strong>Итог</strong><p>${esc(report.conclusion)}</p></div>`;
}

export function buildFinalAuditReportFillableHtml(data: ReportData): string {
  return buildFinalAuditReportPrintHtml(data);
}

export function buildFinalAuditReportSections(data: ReportData): FinalAuditReport {
  return buildFinalAuditReport(data);
}
