/* eslint-disable @typescript-eslint/no-explicit-any */
import type { AiGenerationResult } from "@/types/ai";
import type { CalculatorResults } from "@/types/calculator";
import { buildAutomationRoadmap } from "./automation-roadmap";
import { buildCompactAutomationMap, buildClientImprovementSummary } from "./automation-map";
import { computeGlobalScore } from "./compute-global-score";
import { annualizeAutomationSaving } from "@/lib/calculator/engine";
import { getLossBreakdown } from "@/lib/calculator/loss-periods";

export interface PresentationSlide {
  type: string;
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: any;
}

export function buildPresentationSlides(input: {
  companyName: string;
  date: string;
  blocks: Array<{ title: string; score: number | null }>;
  findings: Array<{
    priority: string;
    title: string;
    description: string | null;
    impactMoney: number | null;
    recommendedActions: string[];
    type?: string;
  }>;
  aiResult?: AiGenerationResult | null;
  calcResults: CalculatorResults;
}): PresentationSlide[] {
  const globalScore = computeGlobalScore(input.blocks);

  const slides: PresentationSlide[] = [
    {
      type: "title",
      title: "Аудит эффективности бизнеса",
      content: { companyName: input.companyName, date: input.date },
    },
    { type: "score", title: "Общий балл", content: { score: globalScore } },
    {
      type: "blocks",
      title: "Оценки по направлениям",
      content: { blocks: input.blocks },
    },
  ];

  const critical = input.findings.filter((f) => f.priority === "p1");
  const important = input.findings.filter((f) => f.priority === "p2");

  if (critical.length > 0 || important.length > 0) {
    slides.push({
      type: "findings",
      title: "Критические и важные находки",
      content: {
        critical,
        important,
        summary: input.aiResult?.global_summary || null,
        topProblems: input.aiResult?.top_problems || [],
      },
    });
  }

  const p1Titles = critical.map((f) => f.title);
  const roadmap = buildAutomationRoadmap(input.aiResult, p1Titles);
  slides.push({
    type: "roadmap",
    title: "Дорожная карта автоматизации",
    content: { steps: roadmap },
  });

  slides.push({
    type: "automation_map",
    title: "Карта автоматизации",
    content: {
      steps: buildCompactAutomationMap({
        blocks: input.blocks.map((b) => ({ title: b.title, score: b.score ?? 0 })),
        findings: input.findings.map((f) => ({
          type: f.type ?? "issue",
          title: f.title,
          description: f.description,
          priority: f.priority,
          impactMoney: f.impactMoney,
          recommendedActions: f.recommendedActions,
        })),
        globalScore,
        aiSummary: input.aiResult ?? null,
        roadmapItems: roadmap.flatMap((s) => s.items),
      }),
    },
  });

  if (input.aiResult?.priority_actions?.length) {
    slides.push({
      type: "actions",
      title: "Приоритетные действия",
      content: { actions: input.aiResult.priority_actions },
    });
  }

  slides.push({
    type: "financial",
    title: "Финансовый эффект",
    content: {
      totalLoss: input.calcResults.total_estimated_loss,
      savingBaseYear: annualizeAutomationSaving(
        input.calcResults.automation_saving_base,
        input.calcResults.months_in_period
      ),
      costOfInactionYear: input.calcResults.cost_of_inaction_year,
      lossBreakdown: getLossBreakdown(input.calcResults.cost_of_inaction_year),
    },
  });

  slides.push({
    type: "client_summary",
    title: "Резюме для клиента",
    content: buildClientImprovementSummary({
      globalScore,
      findings: input.findings.map((f) => ({
        type: f.type ?? "issue",
        title: f.title,
        description: f.description,
        priority: f.priority,
        impactMoney: f.impactMoney,
        recommendedActions: f.recommendedActions,
      })),
      aiSummary: input.aiResult ?? null,
      financial: input.calcResults,
      blocks: input.blocks.map((b) => ({ title: b.title, score: b.score ?? 0 })),
    }),
  });

  slides.push({
    type: "cta",
    title: "Следующий шаг",
    content: {
      text:
        input.aiResult?.sales_transition ||
        "Готовы устранить потери и автоматизировать ключевые процессы?",
    },
  });

  return slides;
}
