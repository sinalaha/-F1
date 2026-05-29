import { AuditAnswerData } from "@/types/audit";

export function answerKeyFromNumber(questionNumber: number): string {
  return `q-${String(questionNumber).padStart(2, "0")}`;
}

export function normalizeAnswersForScoring(
  answers: Record<string, AuditAnswerData>,
  questions: Array<{ id: string; questionNumber: number }>
): Record<string, AuditAnswerData> {
  const normalized: Record<string, AuditAnswerData> = {};

  for (const q of questions) {
    const key = answerKeyFromNumber(q.questionNumber);
    const ans = answers[q.id] ?? answers[key];
    if (ans) normalized[key] = ans;
  }

  return normalized;
}

export function hasAnswerData(answer: AuditAnswerData | undefined): boolean {
  if (!answer) return false;
  return Boolean(
    answer.value ||
      answer.numericValue !== undefined ||
      (answer.selectedOptions && answer.selectedOptions.length > 0)
  );
}
