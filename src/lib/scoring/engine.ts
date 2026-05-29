import { BLOCK_SCORE_WEIGHTS, DIMENSION_WEIGHTS } from "@/constants/scoring-weights";
import { AuditAnswerData, RiskFlagKey } from "@/types/audit";
import { CalculatorInputs } from "@/types/calculator";
import { scoringRules } from "./rules";

export interface BlockScore {
  dimension: string;
  ruleBasedScore: number;
  numericMetricScore: number;
  manualAdjustment: number;
  finalScore: number;
  riskFlags: RiskFlagKey[];
}

export function calculateBlockScore(
  templateSlug: string,
  answers: Record<string, AuditAnswerData>,
  calculatorInputs: Partial<CalculatorInputs>,
  manualAdjustment: number = 0
): BlockScore {
  const rules = scoringRules[templateSlug];
  if (!rules) {
    return {
      dimension: templateSlug,
      ruleBasedScore: 50,
      numericMetricScore: 50,
      manualAdjustment,
      finalScore: 50,
      riskFlags: [],
    };
  }

  const ruleBasedScore = rules.calculateRuleScore(answers);
  const numericMetricScore = rules.calculateNumericScore(answers, calculatorInputs);
  const riskFlags = rules.detectRiskFlags(answers, calculatorInputs);

  const clampedManual = Math.max(-20, Math.min(20, manualAdjustment));

  const finalScore = Math.max(0, Math.min(100,
    ruleBasedScore * BLOCK_SCORE_WEIGHTS.rule_based +
    numericMetricScore * BLOCK_SCORE_WEIGHTS.numeric_metric +
    clampedManual * BLOCK_SCORE_WEIGHTS.manual_adjustment * 5
  ));

  return {
    dimension: templateSlug,
    ruleBasedScore,
    numericMetricScore,
    manualAdjustment: clampedManual,
    finalScore: Math.round(finalScore),
    riskFlags,
  };
}

export function calculateGlobalScore(blockScores: Record<string, number>): number {
  let totalWeight = 0;
  let weightedSum = 0;

  for (const [dimension, weight] of Object.entries(DIMENSION_WEIGHTS)) {
    const score = blockScores[dimension];
    if (score !== undefined) {
      weightedSum += score * weight;
      totalWeight += weight;
    }
  }

  if (totalWeight === 0) return 0;
  return Math.round(weightedSum / totalWeight);
}
