/** Скачивание PDF-отчёта с сервера (бинарный файл). */
export async function downloadAuditPdf(auditId: string, companyName: string): Promise<void> {
  const res = await fetch(`/api/pdf?auditId=${encodeURIComponent(auditId)}`, {
    method: "GET",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      typeof err?.error === "string" ? err.error : `Ошибка генерации PDF (HTTP ${res.status})`
    );
  }

  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition");
  let filename = `audit-report-${companyName || "audit"}.pdf`;
  const match = disposition?.match(/filename="([^"]+)"/);
  if (match?.[1]) filename = match[1];

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
