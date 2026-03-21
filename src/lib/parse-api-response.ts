/**
 * Разбор ответа API: пустое тело и HTML при 500 дают "Unexpected end of JSON input" у res.json().
 */
export function parseApiJson<T>(text: string, status: number, ok: boolean): T {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error(
      `Пустой ответ сервера (HTTP ${status}). Проверьте, что PostgreSQL запущен и DATABASE_URL в .env верный.`
    );
  }
  let data: unknown;
  try {
    data = JSON.parse(trimmed);
  } catch {
    throw new Error(
      `Ответ сервера не JSON (HTTP ${status}). Возможно, ошибка на сервере — смотрите терминал Next.js.`
    );
  }
  if (!ok) {
    const msg = (data as { error?: string }).error;
    throw new Error(msg || `Ошибка запроса (HTTP ${status})`);
  }
  return data as T;
}
