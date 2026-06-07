import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, getSessionUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { Prisma } from "@prisma/client";
import { v4 as uuid } from "uuid";
import { computeGlobalScore } from "@/lib/report/compute-global-score";

export async function GET() {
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

    const audits = await prisma.audit.findMany({
      where: { userId },
      include: {
        client: { select: { companyName: true, contactName: true, industry: true } },
        blocks: { select: { score: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = audits.map((a) => {
      const hasScoredBlock = a.blocks.some((b) => b.score != null);
      return {
        ...a,
        globalScore: hasScoredBlock
          ? computeGlobalScore(a.blocks.map((b) => ({ score: b.score })))
          : null,
      };
    });

    return NextResponse.json(result);
  } catch (e) {
    console.error("[GET /api/audits]", e);
    return NextResponse.json(
      { error: "Не удалось загрузить аудиты. Проверьте подключение к базе данных." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const { companyName, contactName, phone, email, website, industry, notes, periodMode, consentAccepted } = body;

    if (!companyName) {
      return NextResponse.json({ error: "Укажите название компании" }, { status: 400 });
    }
    if (!consentAccepted) {
      return NextResponse.json({ error: "Нужно согласие на обработку данных" }, { status: 400 });
    }

    const client = await prisma.client.create({
      data: {
        id: uuid(),
        companyName,
        contactName: contactName || null,
        phone: phone || null,
        email: email || null,
        website: website || null,
        industry: industry || null,
        notes: notes || null,
      },
    });

    const blockTemplates = await prisma.blockTemplate.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: "asc" },
    });

    const auditId = uuid();
    const audit = await prisma.audit.create({
      data: {
        id: auditId,
        userId,
        clientId: client.id,
        periodMode: periodMode || "month",
        consentAccepted: true,
        consentAcceptedAt: new Date(),
        status: "draft",
        blocks: {
          create: blockTemplates.map((bt) => ({
            id: uuid(),
            blockTemplateId: bt.id,
          })),
        },
      },
      include: {
        client: true,
        blocks: { include: { blockTemplate: true } },
      },
    });

    await prisma.auditEvent.create({
      data: { id: uuid(), auditId: audit.id, type: "audit_created", userId },
    });

    return NextResponse.json(audit, { status: 201 });
  } catch (e) {
    console.error("[POST /api/audits]", e);
    const msg = e instanceof Error ? e.message : "";
    let message =
      "Не удалось создать аудит. Смотрите лог сервера Next.js.";
    if (msg.includes("Can't reach database server")) {
      message =
        "Нет связи с базой данных (PostgreSQL). Запустите БД и проверьте DATABASE_URL.";
    } else if (/Authentication failed|credentials.*not valid|P1010/i.test(msg)) {
      message =
        "Неверный логин или пароль PostgreSQL в DATABASE_URL. После смены контейнера Docker обновите пароль в .env или поднимите БД: docker compose up -d (см. docker-compose.yml).";
    } else if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2003" &&
      String(e.meta?.field_name ?? "").includes("user")
    ) {
      message =
        "Сессия устарела (профиль пользователя в базе сменился). Выйдите из аккаунта и войдите снова.";
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
