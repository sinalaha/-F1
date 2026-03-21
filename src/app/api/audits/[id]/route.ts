import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const audit = await prisma.audit.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      blocks: {
        include: { blockTemplate: { include: { questions: { where: { isActive: true }, orderBy: { orderIndex: "asc" } } } } },
        orderBy: { blockTemplate: { orderIndex: "asc" } },
      },
      answers: true,
      calculatorInputs: true,
      findings: { orderBy: { priority: "asc" } },
      aiOutputs: { orderBy: { createdAt: "desc" } },
      reports: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!audit) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json(audit);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { status, periodMode, currentBlockIndex, progress } = body;

  const updateData: Record<string, unknown> = {};
  if (status) updateData.status = status;
  if (periodMode) updateData.periodMode = periodMode;
  if (currentBlockIndex !== undefined) updateData.currentBlockIndex = currentBlockIndex;
  if (progress !== undefined) updateData.progress = progress;
  if (status === "completed") updateData.completedAt = new Date();

  const audit = await prisma.audit.update({
    where: { id: params.id },
    data: updateData,
  });

  return NextResponse.json(audit);
}
