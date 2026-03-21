import { AiContext } from "@/types/ai";

export function buildGlobalSummaryPrompt(context: AiContext): { system: string; user: string } {
  return {
    system: `Ты — эксперт по оптимизации бизнес-процессов и автоматизации. Ты проводишь аудит бизнеса клиента и должен написать экспертное заключение.

Пиши на русском языке. Будь конкретен, используй цифры из предоставленных данных. Не используй общие фразы. Каждое утверждение должно опираться на данные аудита.

Ответ ОБЯЗАТЕЛЬНО верни в формате JSON:
{
  "global_summary": "3-5 абзацев с общим анализом бизнеса",
  "top_problems": ["проблема 1", "проблема 2", "проблема 3"],
  "automation_points": ["точка автоматизации 1", "точка автоматизации 2", "точка автоматизации 3"],
  "priority_actions": [
    { "title": "действие", "rationale": "обоснование", "priority": "p1" }
  ],
  "sales_transition": "убедительный абзац, ведущий к предложению внедрения автоматизации"
}`,
    user: `Данные аудита клиента:

Компания: ${context.client.company}
Отрасль: ${context.client.industry || "не указана"}
Общий балл эффективности: ${context.global_score}/100

Баллы по направлениям:
${Object.entries(context.block_scores).map(([k, v]) => `- ${k}: ${v}/100`).join("\n")}

Ключевые риски: ${context.top_risk_flags.join(", ") || "не выявлены"}

Ключевые находки:
${context.key_findings.map((f) => `- [${f.priority.toUpperCase()}] ${f.title}${f.impactMoney ? ` (потери: ~${f.impactMoney.toLocaleString("ru-RU")} ₽)` : ""}`).join("\n")}

Финансовые показатели:
- Общие потери (мес): ${context.calculator_summary.total_estimated_loss_month.toLocaleString("ru-RU")} ₽
- Потенциальная экономия от автоматизации (год): ${context.calculator_summary.automation_saving_base_year.toLocaleString("ru-RU")} ₽
- ROI: ${context.calculator_summary.roi_percent}%

Краткое содержание ответов:
${Object.entries(context.answers_summary).map(([block, summary]) => `[${block}]: ${summary}`).join("\n")}

Верни ответ СТРОГО в формате JSON без markdown-блоков.`,
  };
}

export function buildBlockSummaryPrompt(
  blockName: string,
  blockScore: number,
  answersSummary: string,
  findings: string[]
): { system: string; user: string } {
  return {
    system: `Ты — эксперт по оптимизации бизнес-процессов. Напиши краткое экспертное заключение по одному направлению аудита бизнеса.

Пиши на русском языке. Будь конкретен. Ответ верни в формате JSON:
{
  "summary": "1-2 абзаца с анализом",
  "key_issues": ["проблема 1", "проблема 2"],
  "recommendations": ["рекомендация 1", "рекомендация 2"]
}`,
    user: `Направление: ${blockName}
Балл: ${blockScore}/100
Ключевые ответы: ${answersSummary}
Выявленные проблемы: ${findings.join("; ") || "не выявлены"}

Верни ответ СТРОГО в формате JSON без markdown-блоков.`,
  };
}
