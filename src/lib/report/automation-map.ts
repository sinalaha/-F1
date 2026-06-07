import type { AiGenerationResult } from "@/types/ai";
import type { CalculatorResults } from "@/types/calculator";
import { annualizeAutomationSaving } from "@/lib/calculator/engine";
import type { ReportBlock, ReportFinding } from "./report-types";

export interface AutomationMapItem {
  emoji: string;
  text: string;
}

export interface AutomationMapStep {
  step: number;
  emoji: string;
  title: string;
  result: string;
  items: AutomationMapItem[];
}

export interface ClientImprovementStep {
  emoji: string;
  title: string;
  action: string;
}

export interface ClientImprovementSummary {
  headline: string;
  overview: string;
  steps: ClientImprovementStep[];
  quickWins: string[];
  expectedOutcome: string;
  callToAction: string;
}

const MAP_TEMPLATE: Omit<AutomationMapStep, "items">[] = [
  { step: 1, emoji: "🔍", title: "Аудит и анализ процессов", result: "карта узких мест" },
  { step: 2, emoji: "🎯", title: "Фиксация целей и KPI", result: "бриф приоритетов" },
  { step: 3, emoji: "📞", title: "Согласование плана работ", result: "план внедрения" },
  { step: 4, emoji: "🗺️", title: "Карта сценариев автоматизации", result: "карта сценариев" },
  { step: 5, emoji: "🎨", title: "Процессы, контент и регламенты", result: "готовые шаблоны" },
  { step: 6, emoji: "⚙️", title: "Настройка интеграций", result: "готовые сценарии" },
  { step: 7, emoji: "🚀", title: "Запуск и обучение команды", result: "работающие автоматизации" },
  { step: 8, emoji: "📊", title: "Аналитика и контроль KPI", result: "отчёт по эффективности" },
];

const ITEM_EMOJIS = ["✅", "💡", "🔗", "📌", "⚡", "🛠️", "📈", "🤝"];
const STEP_EMOJIS = ["🔴", "🟠", "🟡", "🟢", "💎"];

function withEmoji(texts: string[], start = 0): AutomationMapItem[] {
  return texts.filter(Boolean).slice(0, 4).map((text, i) => ({
    emoji: ITEM_EMOJIS[(start + i) % ITEM_EMOJIS.length],
    text,
  }));
}

function weakestBlocks(blocks: ReportBlock[]): string[] {
  return [...blocks]
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map((b) => `${b.title} — балл ${b.score}/100`);
}

function findingTexts(findings: ReportFinding[], priority: string, limit = 3): string[] {
  return findings.filter((f) => f.priority === priority).slice(0, limit).map((f) => f.title);
}

function recommendedFromFindings(findings: ReportFinding[], limit = 4): string[] {
  const out: string[] = [];
  for (const f of findings) {
    for (const a of f.recommendedActions) {
      if (out.length >= limit) break;
      out.push(a);
    }
    if (out.length >= limit) break;
  }
  return out;
}

export function buildAutomationMap(params: {
  blocks: ReportBlock[];
  findings: ReportFinding[];
  globalScore: number;
  aiSummary: AiGenerationResult | null;
  roadmapItems: string[];
}): AutomationMapStep[] {
  const { blocks, findings, globalScore, aiSummary, roadmapItems } = params;
  const problems = aiSummary?.top_problems ?? [];
  const automation = aiSummary?.automation_points ?? [];
  const actions = (aiSummary?.priority_actions ?? []).map((a) => a.title);
  const p1 = findingTexts(findings, "p1");
  const p2 = findingTexts(findings, "p2");
  const recs = recommendedFromFindings(findings);

  const itemSets: string[][] = [
    [
      `Общий балл эффективности: ${globalScore}/100`,
      ...weakestBlocks(blocks),
      problems[0] ?? "Зафиксировать текущие процессы продаж и операций",
    ],
    [
      ...problems.slice(0, 2),
      ...p1.slice(0, 2),
      actions[0] ?? "Определить 3 ключевых KPI на ближайший квартал",
    ],
    [
      ...actions.slice(0, 2),
      "Согласовать ответственных и сроки по этапам",
      p1[0] ? `Закрыть критичное: ${p1[0]}` : "Утвердить дорожную карту с командой",
    ],
    [
      ...automation.slice(0, 3),
      automation[3] ?? "Связать CRM, мессенджеры и учёт в единый контур",
    ],
    [
      ...p2.slice(0, 2),
      ...recs.slice(0, 2),
      "Обновить скрипты, шаблоны и регламенты коммуникации",
    ],
    [
      ...roadmapItems.slice(0, 3),
      "Настроить триггеры, уведомления и автоматические задачи",
    ],
    [
      roadmapItems[3] ?? "Провести обучение команды по новым сценариям",
      "Запустить пилот на одном направлении",
      "Проверить стабильность интеграций",
    ],
    [
      "Еженедельный контроль KPI и конверсий",
      "A/B-тест ключевых сценариев",
      "Ежемесячный отчёт по экономии и KPI",
    ],
  ];

  return MAP_TEMPLATE.map((tpl, i) => ({
    ...tpl,
    items: withEmoji(itemSets[i], i),
  }));
}

/** Сжатая карта для презентации: 1 пункт на шаг, короткий текст */
export function buildCompactAutomationMap(params: Parameters<typeof buildAutomationMap>[0]): AutomationMapStep[] {
  return buildAutomationMap(params).map((step) => ({
    ...step,
    items: step.items.slice(0, 1).map((item) => ({
      ...item,
      text: item.text.length > 72 ? `${item.text.slice(0, 69)}…` : item.text,
    })),
  }));
}

function scoreHeadline(score: number): string {
  if (score < 40) return "Бизнесу нужны срочные изменения — начните с критичных зон";
  if (score < 60) return "Есть существенный потенциал роста через системные улучшения";
  if (score < 80) return "Хорошая база — усилите автоматизацию и контроль KPI";
  return "Высокая зрелость — масштабируйте лучшие практики";
}

export function buildClientImprovementSummary(params: {
  globalScore: number;
  findings: ReportFinding[];
  aiSummary: AiGenerationResult | null;
  financial: CalculatorResults | null;
  blocks: ReportBlock[];
}): ClientImprovementSummary {
  const { globalScore, findings, aiSummary, financial, blocks } = params;
  const actions = aiSummary?.priority_actions ?? [];
  const automation = aiSummary?.automation_points ?? [];
  const p1count = findings.filter((f) => f.priority === "p1").length;

  const overview =
    aiSummary?.global_summary ||
    (globalScore < 40
      ? `Аудит показал критический уровень эффективности (${globalScore}/100). Выявлено ${p1count} критических зон — без их устранения рост бизнеса будет ограничен.`
      : `Аудит показал балл ${globalScore}/100. Ниже — конкретные шаги для улучшения процессов, продаж и автоматизации.`);

  const steps: ClientImprovementStep[] =
    actions.length > 0
      ? actions.slice(0, 5).map((a, i) => ({
          emoji: STEP_EMOJIS[i] ?? "📌",
          title: a.title,
          action: a.rationale,
        }))
      : findings.slice(0, 5).map((f, i) => ({
          emoji: STEP_EMOJIS[i] ?? "📌",
          title: f.title,
          action: f.recommendedActions[0] ?? "Назначить ответственного и срок устранения",
        }));

  const weak = weakestBlocks(blocks);
  const quickWins =
    automation.length > 0
      ? automation.slice(0, 4)
      : [
          "Автоматизировать обработку входящих заявок",
          "Настроить напоминания менеджерам по сделкам",
          weak[0] ? `Усилить направление: ${weak[0].split(" — ")[0]}` : "Внедрить еженедельный контроль KPI",
        ];

  let expectedOutcome =
    "Снижение потерь, рост конверсии и предсказуемость процессов в течение 2–3 месяцев.";
  if (financial) {
    const yearlySaving = annualizeAutomationSaving(
      financial.automation_saving_base,
      financial.months_in_period
    );
    const yearlyLoss = financial.cost_of_inaction_year;
    expectedOutcome = `Снижение потерь и рост эффективности: потенциальная экономия ~${Math.round(yearlySaving).toLocaleString("ru-RU")} ₽ в год при текущих оценках потерь ~${Math.round(yearlyLoss).toLocaleString("ru-RU")} ₽/год.`;
  }

  return {
    headline: scoreHeadline(globalScore),
    overview,
    steps,
    quickWins,
    expectedOutcome,
    callToAction:
      aiSummary?.sales_transition ||
      "Следующий шаг — обсудить с AI Delivery план внедрения: мы поможем приоритизировать задачи и запустить автоматизацию поэтапно.",
  };
}
