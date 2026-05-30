import { AiContext } from "@/types/ai";

export function buildGlobalSummaryPrompt(context: AiContext): { system: string; user: string } {
  return {
    system: `Ты — эксперт по оптимизации бизнес-процессов и автоматизации. Ты проводишь аудит бизнеса клиента и пишешь экспертное заключение.

ЯЗЫК: только русский. Запрещены английские формулировки в любых полях JSON (включая title и rationale в priority_actions).

Будь конкретен, используй цифры из данных. Каждое утверждение должно опираться на факты аудита.

Верни только JSON (пример структуры и языка):
{
  "global_summary": "По результатам аудита...",
  "top_problems": ["Ручная обработка заявок", "Нет единой CRM"],
  "automation_points": ["Автоматизация входящих заявок"],
  "priority_actions": [
    { "title": "Внедрить CRM-систему", "rationale": "Снизит потери заявок", "priority": "p1" }
  ],
  "sales_transition": "Результаты аудита показывают..."
}`,
    user: `Данные аудита клиента:

Компания: ${context.client.company}
Отрасль: ${context.client.industry || "не указана"}
Общий балл эффективности: ${context.global_score}/100

Баллы по направлениям:
${Object.entries(context.block_scores).map(([k, v]) => `- ${k}: ${v}/100`).join("\n")}

Ключевые риски: ${context.top_risk_flags.join(", ") || "не выявлены"}

Ключевые находки:
${context.key_findings
  .map(
    (f) =>
      `- [${f.priority.toUpperCase()}] ${f.title}${
        f.impactMoney ? ` (потери: ~${f.impactMoney.toLocaleString("ru-RU")} ₽)` : ""
      }`
  )
  .join("\n")}

Финансовые показатели:
- Потери за период: ${context.calculator_summary.total_estimated_loss_period.toLocaleString("ru-RU")} ₽
- Потенциальная экономия от автоматизации (год): ${context.calculator_summary.automation_saving_base_year.toLocaleString("ru-RU")} ₽
- Годовая стоимость бездействия: ${context.calculator_summary.cost_of_inaction_year.toLocaleString("ru-RU")} ₽

Краткое содержание ответов:
${Object.entries(context.answers_summary).map(([block, summary]) => `[${block}]: ${summary}`).join("\n")}

Верни ответ СТРОГО в формате JSON без markdown-блоков. Все текстовые поля — только на русском языке.`,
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
