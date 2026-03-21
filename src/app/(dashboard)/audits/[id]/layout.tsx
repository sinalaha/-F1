/**
 * Нужно для `output: 'export'` (GitHub Pages): без generateStaticParams сборка падает на [id].
 * Пустой массив: на статике не создаём HTML для конкретных id (API на Pages нет).
 * `dynamicParams` не отключаем — в `next dev` маршруты /audits/:id по-прежнему работают.
 */
export function generateStaticParams() {
  return [];
}

export default function AuditIdLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
