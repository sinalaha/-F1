import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const inputs = await prisma.calculatorInput.findMany({
    where: { auditId: params.id },
  });

  return NextResponse.json(inputs);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { inputs } = body as { inputs: Array<{ key: string; value: number; source?: string; confidence?: string }> };

  for (const input of inputs) {
    await prisma.calculatorInput.upsert({
      where: { auditId_key: { auditId: params.id, key: input.key } },
      update: { value: input.value, source: input.source || "manual", confidence: input.confidence || "medium" },
      create: { id: uuid(), auditId: params.id, key: input.key, value: input.value, source: input.source || "manual", confidence: input.confidence || "medium" },
    });
  }

  return NextResponse.json({ saved: inputs.length });
}
