import type { AiGenerationResult } from "@/types/ai";
import type { CalculatorResults } from "@/types/calculator";
import type { RoadmapStep } from "./automation-roadmap";
import type { AutomationMapStep, ClientImprovementSummary } from "./automation-map";

export interface ReportFinding {
  type: string;
  title: string;
  description: string | null;
  priority: string;
  impactMoney: number | null;
  recommendedActions: string[];
}

export interface ReportBlock {
  title: string;
  score: number;
}

export interface ReportData {
  companyName: string;
  contactName: string;
  date: string;
  globalScore: number;
  blocks: ReportBlock[];
  findings: ReportFinding[];
  aiSummary: AiGenerationResult | null;
  financial: CalculatorResults | null;
  roadmap: RoadmapStep[];
  automationMap: AutomationMapStep[];
  clientSummary: ClientImprovementSummary;
}

export type ReportViewerPageId =
  | "cover"
  | "score"
  | "blocks"
  | "findings-critical"
  | "findings-important"
  | "financial"
  | "roadmap"
  | "automation-map"
  | "actions"
  | "client-summary"
  | "final-report";

export interface ReportViewerPage {
  id: ReportViewerPageId;
  title: string;
  /** Декоративный референс-макет из присланных скриншотов */
  referenceImage?: string;
}

export const REPORT_VIEWER_PAGES: ReportViewerPage[] = [
  { id: "cover", title: "Обложка", referenceImage: "/report-slides/01-cover.png" },
  { id: "score", title: "Общий балл", referenceImage: "/report-slides/02-score.png" },
  { id: "blocks", title: "Направления", referenceImage: "/report-slides/03-blocks.png" },
  { id: "findings-critical", title: "Критические находки", referenceImage: "/report-slides/04-findings.png" },
  { id: "findings-important", title: "Важные находки" },
  { id: "financial", title: "Финансовый эффект" },
  { id: "roadmap", title: "Дорожная карта" },
  { id: "automation-map", title: "Карта автоматизации" },
  { id: "actions", title: "Приоритетные действия" },
  { id: "client-summary", title: "Резюме для клиента" },
  { id: "final-report", title: "Итоговый отчёт" },
];

/** Тёмный неоновый градиент: чёрный + фиолетовый + синий */
export const REPORT_SLIDE_GRADIENT =
  "bg-gradient-to-br from-[#050508] via-[#1a0a3e] to-[#0a1a3a]";

/** Пользовательские правки для самостоятельного заполнения отчёта */
export interface ReportEditableDraft {
  companyName: string;
  contactName: string;
  date: string;
  executiveSummary: string;
  sectionNotes: Partial<Record<ReportViewerPageId, string>>;
  additionalActions: string;
  financialNotes: string;
}

export function createEmptyDraft(data: ReportData): ReportEditableDraft {
  return {
    companyName: data.companyName,
    contactName: data.contactName,
    date: data.date,
    executiveSummary: data.aiSummary?.global_summary ?? "",
    sectionNotes: {},
    additionalActions: "",
    financialNotes: "",
  };
}

