import type { ReportEditableDraft } from "./report-types";

const PREFIX = "audit-report-draft:";

export function loadReportDraft(auditId: string): ReportEditableDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${PREFIX}${auditId}`);
    if (!raw) return null;
    return JSON.parse(raw) as ReportEditableDraft;
  } catch {
    return null;
  }
}

export function saveReportDraft(auditId: string, draft: ReportEditableDraft): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(`${PREFIX}${auditId}`, JSON.stringify(draft));
}

export function clearReportDraft(auditId: string): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(`${PREFIX}${auditId}`);
}
