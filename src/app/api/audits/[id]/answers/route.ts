import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";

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

  return NextResponse.json({ saved: results.length, progress });
}
