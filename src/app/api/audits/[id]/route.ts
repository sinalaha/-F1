import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userId = getSessionUserId(session);
    if (!userId) {
      return NextResponse.json(
        { error: "Сессия без id пользователя. Выйдите и войдите снова." },
        { status: 401 }
      );
    }

    const audit = await prisma.audit.findUnique({
      where: { id: params.id },
      include: {
        client: true,
        blocks: {
          include: {
            blockTemplate: {
              include: { questions: { where: { isActive: true }, orderBy: { orderIndex: "asc" } } },
            },
          },
          orderBy: { blockTemplate: { orderIndex: "asc" } },
        },
        answers: true,
        calculatorInputs: true,
        findings: { orderBy: { priority: "asc" } },
        aiOutputs: { orderBy: { createdAt: "desc" } },
        reports: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!audit || audit.userId !== userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(audit);
  } catch (e) {
    console.error("[GET /api/audits/[id]]", e);
    return NextResponse.json({ error: "Ошибка загрузки аудита" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userId = getSessionUserId(session);
    if (!userId) {
      return NextResponse.json(
        { error: "Сессия без id пользователя. Выйдите и войдите снова." },
        { status: 401 }
      );
    }

    const existing = await prisma.audit.findUnique({
      where: { id: params.id },
      select: { userId: true, archivedAt: true },
    });
    if (!existing || existing.userId !== userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await req.json();
    const { status, periodMode, currentBlockIndex, progress } = body;

    const updateData: Record<string, unknown> = {};
    if (status) updateData.status = status;
    if (periodMode) updateData.periodMode = periodMode;
    if (currentBlockIndex !== undefined) updateData.currentBlockIndex = currentBlockIndex;
    if (progress !== undefined) updateData.progress = progress;
    if (status === "completed") updateData.completedAt = new Date();
    if (status === "archived") updateData.archivedAt = new Date();
    else if (status && existing.archivedAt) updateData.archivedAt = null;

    const audit = await prisma.audit.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json(audit);
  } catch (e) {
    console.error("[PATCH /api/audits/[id]]", e);
    return NextResponse.json({ error: "Не удалось обновить аудит" }, { status: 500 });
  }
}
