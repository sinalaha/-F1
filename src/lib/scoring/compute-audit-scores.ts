import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";
import { deriveInputsFromAnswers } from "@/lib/calculator/formulas";
import { prisma } from "@/lib/db/prisma";
import { AuditAnswerData } from "@/types/audit";
import { CalculatorInputs } from "@/types/calculator";
import { answerKeyFromNumber, hasAnswerData, normalizeAnswersForScoring } from "./answer-keys";
import { calculateBlockScore, calculateGlobalScore } from "./engine";

export interface ScoringBlockInput {
  id: string;
  slug: string;
  scoreDimension: string;
  questions: Array<{ id: string; questionNumber: number }>;
  manualAdjustment?: number;
}

export interface AuditScoresResult {
  globalScore: number;
  blockScoresMap: Record<string, number>;
  byBlockId: Record<string, number>;
  riskFlags: string[];
}

export function computeAuditScores(
  blocks: ScoringBlockInput[],
  answers: Record<string, AuditAnswerData>,
  calculatorInputs: Partial<CalculatorInputs> = {}
): AuditScoresResult {
  const allQuestions = blocks.flatMap((b) => b.questions);
  const normalizedAll = normalizeAnswersForScoring(answers, allQuestions);
  const derived = deriveInputsFromAnswers(normalizedAll, calculatorInputs);
  const mergedInputs = {
    ...DEFAULT_CALCULATOR_INPUTS,
    ...derived,
    ...calculatorInputs,
  } as CalculatorInputs;

  const byBlockId: Record<string, number> = {};
  const blockScoresMap: Record<string, number> = {};
  const allRiskFlags: string[] = [];

  for (const block of blocks) {
    const blockAnswers = normalizeAnswersForScoring(answers, block.questions);
    const hasAnyAnswer = block.questions.some((q) =>
      hasAnswerData(blockAnswers[answerKeyFromNumber(q.questionNumber)])
    );

    const scoreResult = calculateBlockScore(
      block.slug,
      blockAnswers,
      mergedInputs,
      block.manualAdjustment || 0
    );

    byBlockId[block.id] = scoreResult.finalScore;
    if (hasAnyAnswer) {
      blockScoresMap[block.scoreDimension] = scoreResult.finalScore;
    }
    allRiskFlags.push(...scoreResult.riskFlags);
  }

  let globalScore = calculateGlobalScore(blockScoresMap);

  if (globalScore === 0) {
    const answeredScores = blocks
      .filter((b) =>
        b.questions.some((q) => hasAnswerData(answers[q.id] ?? answers[answerKeyFromNumber(q.questionNumber)]))
      )
      .map((b) => byBlockId[b.id]);

    if (answeredScores.length > 0) {
      globalScore = Math.round(
        answeredScores.reduce((sum, score) => sum + score, 0) / answeredScores.length
      );
    }
  }

  return {
    globalScore,
    blockScoresMap,
    byBlockId,
    riskFlags: Array.from(new Set(allRiskFlags)),
  };
}

export async function persistAuditScores(auditId: string): Promise<AuditScoresResult | null> {
  const audit = await prisma.audit.findUnique({
    where: { id: auditId },
    include: {
      answers: { include: { question: true } },
      blocks: { include: { blockTemplate: { include: { questions: true } } } },
      calculatorInputs: true,
    },
  });

  if (!audit) return null;

  const answersMap: Record<string, AuditAnswerData> = {};
  for (const a of audit.answers) {
    answersMap[a.questionId] = {
      questionId: a.questionId,
      value: a.value || undefined,
      numericValue: a.numericValue ?? undefined,
      selectedOptions: a.selectedOptions,
    };
  }

  const inputsFromDb: Record<string, number> = {};
  for (const inp of audit.calculatorInputs) {
    inputsFromDb[inp.key] = inp.value;
  }

  const scoringBlocks: ScoringBlockInput[] = audit.blocks.map((block) => ({
    id: block.id,
    slug: block.blockTemplate.slug,
    scoreDimension: block.blockTemplate.scoreDimension,
    questions: block.blockTemplate.questions.map((q) => ({
      id: q.id,
      questionNumber: q.questionNumber,
    })),
    manualAdjustment: block.manualAdjustment || 0,
  }));

  const result = computeAuditScores(scoringBlocks, answersMap, inputsFromDb);

  for (const block of audit.blocks) {
    const hasAnyAnswer = block.blockTemplate.questions.some((q) =>
      hasAnswerData(answersMap[q.id])
    );

    if (!hasAnyAnswer) {
      await prisma.auditBlock.update({
        where: { id: block.id },
        data: { score: null, riskLevel: null },
      });
      continue;
    }

    const score = result.byBlockId[block.id];
    await prisma.auditBlock.update({
      where: { id: block.id },
      data: {
        score,
        riskLevel:
          score < 40 ? "critical" : score < 60 ? "high" : score < 80 ? "medium" : "low",
      },
    });
  }

  return result;
}
