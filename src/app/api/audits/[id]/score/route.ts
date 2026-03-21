import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { calculateBlockScore, calculateGlobalScore } from "@/lib/scoring/engine";
import { deriveInputsFromAnswers } from "@/lib/calculator/formulas";
import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";
import { AuditAnswerData } from "@/types/audit";
import { CalculatorInputs } from "@/types/calculator";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const audit = await prisma.audit.findUnique({
    where: { id: params.id },
    include: {
      answers: { include: { question: true } },
      blocks: { include: { blockTemplate: { include: { questions: true } } } },
      calculatorInputs: true,
    },
  });

  if (!audit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const answersMap: Record<string, AuditAnswerData> = {};
  for (const a of audit.answers) {
    answersMap[a.questionId] = {
      questionId: a.questionId,
      value: a.value || undefined,
      numericValue: a.numericValue || undefined,
      selectedOptions: a.selectedOptions,
    };
  }

  const inputsFromDb: Record<string, number> = {};
  for (const inp of audit.calculatorInputs) {
    inputsFromDb[inp.key] = inp.value;
  }
  const derived = deriveInputsFromAnswers(answersMap, inputsFromDb);
  const mergedInputs = { ...DEFAULT_CALCULATOR_INPUTS, ...derived, ...inputsFromDb } as CalculatorInputs;

  const blockScoresMap: Record<string, number> = {};
  const allRiskFlags: string[] = [];

  for (const block of audit.blocks) {
    const slug = block.blockTemplate.scoreDimension;
    const blockAnswers: Record<string, AuditAnswerData> = {};
    for (const q of block.blockTemplate.questions) {
      if (answersMap[q.id]) blockAnswers[q.id] = answersMap[q.id];
    }

    const scoreResult = calculateBlockScore(slug, blockAnswers, mergedInputs, block.manualAdjustment || 0);

    await prisma.auditBlock.update({
      where: { id: block.id },
      data: {
        score: scoreResult.finalScore,
        riskLevel: scoreResult.finalScore < 40 ? "critical" : scoreResult.finalScore < 60 ? "high" : scoreResult.finalScore < 80 ? "medium" : "low",
      },
    });

    blockScoresMap[slug] = scoreResult.finalScore;
    allRiskFlags.push(...scoreResult.riskFlags);
  }

  const globalScore = calculateGlobalScore(blockScoresMap);

  return NextResponse.json({ globalScore, blockScores: blockScoresMap, riskFlags: Array.from(new Set(allRiskFlags)) });
}
