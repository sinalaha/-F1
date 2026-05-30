export type AiGenerationType =
  | "global_summary"
  | "block_summary"
  | "recommendations"
  | "sales_transition"
  | "pdf_executive_summary";

export interface AiContext {
  client: {
    company: string;
    industry: string | null;
  };
  global_score: number;
  block_scores: Record<string, number>;
  top_risk_flags: string[];
  key_findings: {
    type: string;
    title: string;
    priority: string;
    impactMoney?: number | null;
  }[];
  calculator_summary: {
    total_estimated_loss_period: number;
    automation_saving_base_year: number;
    cost_of_inaction_year: number;
  };
  answers_summary: Record<string, string>;
}

export interface AiGenerationResult {
  global_summary: string;
  top_problems: string[];
  automation_points: string[];
  priority_actions: {
    title: string;
    rationale: string;
    priority: "p1" | "p2" | "p3";
  }[];
  sales_transition: string;
}

export interface AiBlockSummary {
  summary: string;
  key_issues: string[];
  recommendations: string[];
}
