/** Средний балл только по блокам с заполненным score (синхронно UI / PDF / презентация). */
export function computeGlobalScore(blocks: Array<{ score: number | null | undefined }>): number {
  const scored = blocks.filter((b) => b.score != null);
  if (scored.length === 0) return 0;
  return Math.round(scored.reduce((s, b) => s + (b.score || 0), 0) / scored.length);
}
