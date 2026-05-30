import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";
import { buildReportDataFromAuditId } from "@/lib/report/build-report-data";
import { generateReportHtml } from "@/lib/report/generate-report-html";
import { buildAuditPdfFilename } from "@/lib/report/report-filename";
import { htmlToPdfBuffer } from "@/lib/pdf/html-to-pdf";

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
    const pdfBuffer = await htmlToPdfBuffer(html);
    const filename = buildAuditPdfFilename(reportData.companyName, reportData.date);

    const version = await prisma.generatedReport.count({ where: { auditId } }) + 1;
    const report = await prisma.generatedReport.create({
      data: {
        id: uuid(),
        auditId,
        filename,
        filepath: `memory://${filename}`,
        version,
        sizeBytes: pdfBuffer.length,
      },
    });

    await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "ready" } });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBuffer.length),
        "X-Report-Id": report.id,
      },
    });
  } catch (e) {
    console.error("[POST /api/pdf]", e);
    await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "failed" } });
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "PDF generation failed" },
      { status: 500 }
    );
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

  try {
    const html = generateReportHtml(reportData);
    const pdfBuffer = await htmlToPdfBuffer(html);
    const filename = buildAuditPdfFilename(reportData.companyName, reportData.date);

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBuffer.length),
      },
    });
  } catch (e) {
    console.error("[GET /api/pdf]", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "PDF generation failed" },
      { status: 500 }
    );
  }
}
