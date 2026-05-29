import type { AiGenerationResult } from "@/types/ai";

export interface RoadmapStep {
  phase: number;
  title: string;
  duration: string;
  items: string[];
}

const DEFAULT_PHASES: Omit<RoadmapStep, "items">[] = [
  { phase: 1, title: "Диагностика и приоритизация", duration: "1–2 нед." },
  { phase: 2, title: "Быстрые победы", duration: "2–4 нед." },
  { phase: 3, title: "Интеграция и автоматизация", duration: "1–2 мес." },
  { phase: 4, title: "Масштабирование и контроль", duration: "2–3 мес." },
];

export function buildAutomationRoadmap(
  aiResult: AiGenerationResult | null | undefined,
  findingTitles: string[] = []
): RoadmapStep[] {
  const points = aiResult?.automation_points ?? [];
  const actions = (aiResult?.priority_actions ?? []).map((a) => a.title);
  const pool = [...points, ...actions, ...findingTitles.slice(0, 3)];

  if (pool.length === 0) {
    return DEFAULT_PHASES.map((p, i) => ({
      ...p,
      items: [
        i === 0 ? "Зафиксировать текущие процессы и узкие места" : "",
        i === 1 ? "Автоматизировать обработку заявок и уведомления" : "",
        i === 2 ? "Связать CRM, мессенджеры и учёт в единый контур" : "",
        i === 3 ? "Внедрить дашборды KPI и регламенты масштабирования" : "",
      ].filter(Boolean),
    }));
  }

  const chunk = (arr: string[], parts: number) => {
    const out: string[][] = Array.from({ length: parts }, () => []);
    arr.forEach((item, idx) => out[idx % parts].push(item));
    return out;
  };

  const distributed = chunk(pool, 4);

  return DEFAULT_PHASES.map((p, i) => ({
    ...p,
    items: distributed[i].length > 0 ? distributed[i] : [`Этап ${i + 1}: согласовать с командой AI Delivery`],
  }));
}
