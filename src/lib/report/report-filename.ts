export function buildAuditPdfFilename(companyName: string, dateStr?: string): string {
  const safeCompany = (companyName || "audit")
    .replace(/[^a-zA-Zа-яА-ЯёЁ0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40) || "audit";
  const date =
    dateStr ||
    new Date().toISOString().slice(0, 10);
  const safeDate = date.replace(/[^\d.-]/g, "").slice(0, 10);
  return `audit-report-${safeCompany}-${safeDate}.pdf`;
}
