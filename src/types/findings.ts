import { FindingType, Priority } from "./audit";

export interface FindingRule {
  id: string;
  condition: (context: FindingContext) => boolean;
  generate: (context: FindingContext) => GeneratedFinding;
}

export interface FindingContext {
  answers: Record<string, AnswerValue>;
  calculatorInputs: Record<string, number>;
  calculatorResults: Record<string, number>;
  blockScores: Record<string, number>;
}

export interface AnswerValue {
  questionNumber: number;
  value?: string;
  numericValue?: number;
  selectedOptions?: string[];
  answerType: string;
}

export interface GeneratedFinding {
  type: FindingType;
  title: string;
  description: string;
  priority: Priority;
  sourceQuestions: number[];
  recommendedActions: string[];
  impactMoney?: number;
  impactTime?: number;
  impactQuality?: number;
}
