import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";
import { buildReportDataFromAuditId } from "@/lib/report/build-report-data";
import { generateReportHtml } from "@/lib/report/generate-report-html";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { auditId } = body;

  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "pending" } });

  try {
    const reportData = await buildReportDataFromAuditId(auditId);
    if (!reportData) {
      await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "failed" } });
      return NextResponse.json({ error: "Audit not found" }, { status: 404 });
    }

    const html = generateReportHtml(reportData);
    const filename = `audit-report-${uuid().slice(0, 8)}.html`;

    const version = await prisma.generatedReport.count({ where: { auditId } }) + 1;
    const report = await prisma.generatedReport.create({
      data: {
        id: uuid(),
        auditId,
        filename,
        filepath: `memory://${filename}`,
        version,
        sizeBytes: Buffer.byteLength(html, "utf-8"),
      },
    });

    await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "ready" } });

    return NextResponse.json({ ...report, html });
  } catch {
    await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "failed" } });
    return NextResponse.json({ error: "PDF generation failed" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const auditId = searchParams.get("auditId");
  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  const reportData = await buildReportDataFromAuditId(auditId);
  if (!reportData) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

  const html = generateReportHtml(reportData);

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="audit-${reportData.companyName}.html"`,
    },
  });
}
