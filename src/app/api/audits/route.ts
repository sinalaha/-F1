import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const audits = await prisma.audit.findMany({
    where: { archivedAt: null },
    include: {
      client: { select: { companyName: true, contactName: true, industry: true } },
      blocks: { select: { score: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = audits.map((a) => ({
    ...a,
    globalScore: a.blocks.length > 0
      ? Math.round(a.blocks.reduce((sum, b) => sum + (b.score || 0), 0) / a.blocks.length)
      : null,
  }));

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { companyName, contactName, phone, email, website, industry, notes, periodMode, consentAccepted } = body;

  if (!companyName) {
    return NextResponse.json({ error: "Company name is required" }, { status: 400 });
  }
  if (!consentAccepted) {
    return NextResponse.json({ error: "Consent is required" }, { status: 400 });
  }

  const userId = (session.user as unknown as { id: string }).id;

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
}
