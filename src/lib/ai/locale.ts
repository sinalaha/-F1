import type { AiGenerationResultValidated } from "./schema";
export function textMatchesRussian(text: string): boolean {
  const letters = text.replace(/[^a-zA-Zа-яА-ЯёЁ]/g, "");
  if (letters.length < 12) return true;
  return (letters.match(/[а-яА-ЯёЁ]/g) ?? []).length / letters.length >= 0.55;
}

export function aiResultMatchesLocale(data: AiGenerationResultValidated): boolean {
  const texts = [
    data.global_summary,
    data.sales_transition,
    ...data.top_problems,
    ...data.automation_points,
    ...data.priority_actions.flatMap((a) => [a.title, a.rationale]),
  ];
  return texts.every((t) => textMatchesRussian(t));
}

export function buildLocaleCorrectionPrompt(rawJson: string): { system: string; user: string } {
  return {
    system: `Ты переводишь JSON-ответ аудита на русский язык.
Сохрани все ключи JSON и структуру без изменений.
Все строковые значения — только на русском языке.
Не добавляй markdown. Верни только валидный JSON.`,
    user: `Переведи на русский язык все текстовые поля в этом JSON:\n${rawJson}`,
  };
}