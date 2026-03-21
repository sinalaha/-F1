import { z } from "zod";

export const aiGenerationResultSchema = z.object({
  global_summary: z.string().min(50),
  top_problems: z.array(z.string()).min(1).max(10),
  automation_points: z.array(z.string()).min(1).max(10),
  priority_actions: z.array(
    z.object({
      title: z.string(),
      rationale: z.string(),
      priority: z.enum(["p1", "p2", "p3"]),
    })
  ).min(1).max(10),
  sales_transition: z.string().min(20),
});

export const aiBlockSummarySchema = z.object({
  summary: z.string().min(20),
  key_issues: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type AiGenerationResultValidated = z.infer<typeof aiGenerationResultSchema>;
export type AiBlockSummaryValidated = z.infer<typeof aiBlockSummarySchema>;

export function parseAiJsonResponse<T>(
  raw: string,
  schema: z.ZodSchema<T>
): { success: true; data: T } | { success: false; error: string } {
  try {
    let cleaned = raw.trim();
    const jsonMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) cleaned = jsonMatch[1].trim();

    const startIdx = cleaned.indexOf("{");
    const endIdx = cleaned.lastIndexOf("}");
    if (startIdx !== -1 && endIdx !== -1) {
      cleaned = cleaned.slice(startIdx, endIdx + 1);
    }

    const parsed = JSON.parse(cleaned);
    const result = schema.safeParse(parsed);

    if (result.success) {
      return { success: true, data: result.data };
    }

    return { success: false, error: `Validation failed: ${JSON.stringify((result as { error: z.ZodError }).error.flatten())}` };
  } catch (e) {
    return { success: false, error: `JSON parse failed: ${(e as Error).message}` };
  }
}

export function generateFallbackSummary(context: {
  companyName: string;
  globalScore: number;
  topProblems: string[];
  totalLoss: number;
  automationSaving: number;
}): AiGenerationResultValidated {
  const scoreLabel = context.globalScore < 40 ? "критическом" : context.globalScore < 60 ? "низком" : context.globalScore < 80 ? "среднем" : "высоком";
  return {
    global_summary: `По результатам аудита компании "${context.companyName}" общий балл эффективности составил ${context.globalScore} из 100, что соответствует ${scoreLabel} уровню зрелости бизнес-процессов.\n\nОбщие оценочные потери бизнеса составляют ~${context.totalLoss.toLocaleString("ru-RU")} ₽ в месяц. При внедрении автоматизации потенциальная экономия может составить ~${context.automationSaving.toLocaleString("ru-RU")} ₽ в год.\n\nОсновные точки роста связаны с автоматизацией рутинных операций, оптимизацией работы с заявками и повышением прозрачности бизнес-процессов.`,
    top_problems: context.topProblems.slice(0, 3).length > 0 ? context.topProblems.slice(0, 3) : ["Требуется детальный анализ"],
    automation_points: [
      "Автоматизация обработки входящих заявок",
      "Автоматическая отчётность и дашборды",
      "Автоматизация типовых коммуникаций с клиентами",
    ],
    priority_actions: [
      { title: "Провести детальный аудит ключевых процессов", rationale: "Необходимо определить конкретные точки автоматизации", priority: "p1" },
      { title: "Внедрить базовую автоматизацию заявок", rationale: "Быстрый эффект на выручку", priority: "p1" },
      { title: "Настроить автоматическую отчётность", rationale: "Снижение ручного труда и повышение видимости", priority: "p2" },
    ],
    sales_transition: `Результаты аудита показывают значительный потенциал для оптимизации. Ежемесячные потери в ~${context.totalLoss.toLocaleString("ru-RU")} ₽ можно существенно сократить через точечную автоматизацию ключевых процессов. Мы готовы разработать и внедрить решения, которые окупятся в течение 2-4 месяцев.`,
  };
}
