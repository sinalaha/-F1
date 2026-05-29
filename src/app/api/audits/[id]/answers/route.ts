import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";
import { deriveInputsFromAnswers } from "@/lib/calculator/formulas";
import { answerKeyFromNumber } from "@/lib/scoring/answer-keys";
import { persistAuditScores } from "@/lib/scoring/compute-audit-scores";
import { AuditAnswerData } from "@/types/audit";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { answers } = body as { answers: Array<{ questionId: string; value?: string; numericValue?: number; selectedOptions?: string[]; auditorNote?: string }> };

  if (!answers || !Array.isArray(answers)) {
    return NextResponse.json({ error: "Answers array required" }, { status: 400 });
  }

  const results = [];
  for (const answer of answers) {
    const result = await prisma.auditAnswer.upsert({
      where: {
        auditId_questionId: {
          auditId: params.id,
          questionId: answer.questionId,
        },
      },
      update: {
        value: answer.value ?? null,
        numericValue: answer.numericValue ?? null,
        selectedOptions: answer.selectedOptions || [],
        auditorNote: answer.auditorNote ?? null,
      },
      create: {
        id: uuid(),
        auditId: params.id,
        questionId: answer.questionId,
        value: answer.value ?? null,
        numericValue: answer.numericValue ?? null,
        selectedOptions: answer.selectedOptions || [],
        auditorNote: answer.auditorNote ?? null,
      },
    });
    results.push(result);
  }

  const totalQuestions = await prisma.questionTemplate.count({ where: { isActive: true } });
  const answeredQuestions = await prisma.auditAnswer.count({
    where: { auditId: params.id, OR: [{ value: { not: null } }, { numericValue: { not: null } }, { selectedOptions: { isEmpty: false } }] },
  });

  const progress = totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;
  await prisma.audit.update({
    where: { id: params.id },
    data: { progress, status: progress > 0 ? "in_progress" : "draft" },
  });

  // Auto-map answers to calculator inputs
  try {
    const allAnswers = await prisma.auditAnswer.findMany({
      where: { auditId: params.id },
      include: { question: true },
    });

    const answerMap: Record<string, AuditAnswerData> = {};
    for (const a of allAnswers) {
      const qKey = answerKeyFromNumber(a.question.questionNumber);
      answerMap[qKey] = {
        questionId: a.questionId,
        value: a.value ?? undefined,
        numericValue: a.numericValue ?? undefined,
        selectedOptions: a.selectedOptions,
      };
    }

    const derived = deriveInputsFromAnswers(answerMap, {});
    for (const [key, value] of Object.entries(derived)) {
      if (value !== undefined && !isNaN(value as number)) {
        await prisma.calculatorInput.upsert({
          where: { auditId_key: { auditId: params.id, key } },
          update: { value: value as number, source: "derived_from_answers" },
          create: { id: uuid(), auditId: params.id, key, value: value as number, source: "derived_from_answers" },
        });
      }
    }
  } catch {
    // Non-critical: don't fail the answer save if auto-mapping has issues
  }

  let scores = null;
  try {
    scores = await persistAuditScores(params.id);
  } catch {
    // Non-critical: answer save succeeds even if score recalc fails
  }

  return NextResponse.json({
    saved: results.length,
    progress,
    globalScore: scores?.globalScore ?? null,
    blockScores: scores?.byBlockId ?? null,
  });
}
