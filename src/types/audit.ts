export type AuditStatus = "draft" | "in_progress" | "completed" | "archived";
export type PeriodMode = "day" | "month" | "quarter" | "year";

export const PERIOD_MODE_LABELS: Record<PeriodMode, string> = {
  day: "День",
  month: "Месяц",
  quarter: "Квартал",
  year: "Год",
};

export const PERIOD_MODE_SHORT_LABELS: Record<PeriodMode, string> = {
  day: "День",
  month: "Мес",
  quarter: "Кв",
  year: "Год",
};

export const PERIOD_MODES: PeriodMode[] = ["day", "month", "quarter", "year"];
export type AiSummaryStatus = "idle" | "pending" | "ready" | "failed";
export type PdfStatus = "idle" | "pending" | "ready" | "failed";

export type AnswerType =
  | "text"
  | "textarea"
  | "number"
  | "currency"
  | "single_select"
  | "multi_select"
  | "boolean"
  | "percent"
  | "duration_minutes"
  | "scale_1_5"
  | "scale_1_10";

export type FindingType =
  | "inefficiency"
  | "automation_point"
  | "risk"
  | "quick_win"
  | "growth_opportunity";

export type Priority = "p1" | "p2" | "p3";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type InputSource = "manual" | "derived_from_answers" | "inferred";
export type InputConfidence = "low" | "medium" | "high";

export interface BlockTemplateData {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  description: string;
  orderIndex: number;
  scoreDimension: string;
}

export interface QuestionTemplateData {
  id: string;
  blockId: string;
  orderIndex: number;
  questionNumber: number;
  text: string;
  helpText?: string;
  answerType: AnswerType;
  required: boolean;
  options?: { value: string; label: string }[];
  calculatorTags: string[];
  scoreTags: string[];
  aiTags: string[];
}

export interface AuditAnswerData {
  questionId: string;
  value?: string;
  numericValue?: number;
  selectedOptions?: string[];
  auditorNote?: string;
}

export interface AuditWithRelations {
  id: string;
  title: string;
  status: AuditStatus;
  periodMode: PeriodMode;
  currentBlockIndex: number;
  progress: number;
  consentAccepted: boolean;
  aiSummaryStatus: AiSummaryStatus;
  pdfStatus: PdfStatus;
  createdAt: Date;
  updatedAt: Date;
  client: {
    id: string;
    companyName: string;
    contactName: string | null;
    phone: string | null;
    email: string | null;
    industry: string | null;
  };
  blocks: {
    id: string;
    blockTemplateId: string;
    score: number | null;
    riskLevel: string | null;
    blockTemplate: {
      id: string;
      slug: string;
      title: string;
      orderIndex: number;
      scoreDimension: string;
    };
  }[];
  answers: AuditAnswerData[];
}

export interface RiskFlag {
  key: string;
  label: string;
  description: string;
  severity: RiskLevel;
}

export const RISK_FLAGS = {
  high_manual_work: { label: "Высокая доля ручного труда", description: "Более 3 часов в день на рутинные задачи", severity: "high" as RiskLevel },
  owner_bottleneck: { label: "Собственник — узкое место", description: "Более 30 часов в неделю на операционные задачи", severity: "critical" as RiskLevel },
  lead_loss_risk: { label: "Потеря заявок", description: "Значительное количество заявок теряется или обрабатывается с опозданием", severity: "critical" as RiskLevel },
  crm_absent: { label: "Нет CRM-системы", description: "Клиенты ведутся в таблицах, мессенджерах или на бумаге", severity: "high" as RiskLevel },
  task_loss_risk: { label: "Потеря задач", description: "Задачи регулярно теряются или забываются", severity: "high" as RiskLevel },
  reporting_manual: { label: "Ручная отчётность", description: "Отчёты формируются вручную, тратится более 5 часов в неделю", severity: "medium" as RiskLevel },
  scaling_break_risk: { label: "Риск при масштабировании", description: "Процессы не выдержат двукратного роста", severity: "high" as RiskLevel },
  poor_visibility: { label: "Низкая видимость бизнеса", description: "Решения принимаются интуитивно, нет дашборда", severity: "medium" as RiskLevel },
  high_error_risk: { label: "Высокий риск ошибок", description: "Ошибки случаются часто и влияют на клиентов", severity: "high" as RiskLevel },
  key_person_dependency: { label: "Зависимость от ключевых людей", description: "Нет базы знаний, процессы держатся на конкретных людях", severity: "high" as RiskLevel },
} as const;

export type RiskFlagKey = keyof typeof RISK_FLAGS;

export const SCORE_DIMENSIONS = [
  { key: "business_clarity", label: "Ясность бизнеса", blockSlug: "business_overview" },
  { key: "team_efficiency", label: "Эффективность команды", blockSlug: "team_routine" },
  { key: "lead_handling", label: "Работа с заявками", blockSlug: "lead_handling" },
  { key: "operations_maturity", label: "Зрелость процессов", blockSlug: "operations" },
  { key: "error_resilience", label: "Устойчивость к ошибкам", blockSlug: "errors_losses" },
  { key: "tooling_maturity", label: "Зрелость инструментов", blockSlug: "tooling_automation" },
  { key: "analytics_visibility", label: "Аналитика и видимость", blockSlug: "analytics_visibility" },
  { key: "scalability_readiness", label: "Готовность к росту", blockSlug: "growth_scalability" },
  { key: "implementation_readiness", label: "Готовность к внедрению", blockSlug: "final_priorities" },
] as const;
