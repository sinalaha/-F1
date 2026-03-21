/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { auditId } = body;

  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  const audit = await prisma.audit.findUnique({
    where: { id: auditId },
    include: {
      client: true,
      blocks: { include: { blockTemplate: true }, orderBy: { blockTemplate: { orderIndex: "asc" } } },
      answers: { include: { question: { include: { block: true } } } },
      findings: { orderBy: { priority: "asc" } },
      aiOutputs: { where: { type: "global_summary", status: "completed" }, orderBy: { createdAt: "desc" }, take: 1 },
      calculatorInputs: true,
    },
  });

  if (!audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

  await prisma.audit.update({ where: { id: auditId }, data: { pdfStatus: "pending" } });

  try {
    const aiSummary = audit.aiOutputs[0]?.output as Record<string, unknown> | null;
    const globalScore = audit.blocks.length > 0
      ? Math.round(audit.blocks.reduce((s, b) => s + (b.score || 0), 0) / audit.blocks.length)
      : 0;

    const html = generateReportHtml({
      companyName: audit.client.companyName,
      contactName: audit.client.contactName || "",
      date: new Date().toLocaleDateString("ru-RU"),
      globalScore,
      blocks: audit.blocks.map((b) => ({ title: b.blockTemplate.title, score: b.score || 0 })),
      findings: audit.findings,
      aiSummary: aiSummary as Record<string, string> | null,
      answers: audit.answers,
    });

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

  const audit = await prisma.audit.findUnique({
    where: { id: auditId },
    include: {
      client: true,
      blocks: { include: { blockTemplate: true }, orderBy: { blockTemplate: { orderIndex: "asc" } } },
      answers: { include: { question: { include: { block: true } } } },
      findings: { orderBy: { priority: "asc" } },
      aiOutputs: { where: { type: "global_summary", status: "completed" }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  if (!audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

  const aiSummary = audit.aiOutputs[0]?.output as Record<string, unknown> | null;
  const globalScore = audit.blocks.length > 0
    ? Math.round(audit.blocks.reduce((s, b) => s + (b.score || 0), 0) / audit.blocks.length)
    : 0;

  const html = generateReportHtml({
    companyName: audit.client.companyName,
    contactName: audit.client.contactName || "",
    date: new Date().toLocaleDateString("ru-RU"),
    globalScore,
    blocks: audit.blocks.map((b) => ({ title: b.blockTemplate.title, score: b.score || 0 })),
    findings: audit.findings,
    aiSummary: aiSummary as Record<string, string> | null,
    answers: audit.answers,
  });

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `inline; filename="audit-${audit.client.companyName}.html"`,
    },
  });
}

function getScoreColor(score: number): string {
  if (score < 40) return "#FF4444";
  if (score < 60) return "#FFB800";
  if (score < 80) return "#FF8C00";
  return "#00D084";
}

function formatCurrency(v: number): string {
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(v);
}

function generateReportHtml(data: {
  companyName: string;
  contactName: string;
  date: string;
  globalScore: number;
  blocks: { title: string; score: number }[];
  findings: Array<{ type: string; title: string; description: string | null; priority: string; impactMoney: number | null; recommendedActions: string[] }>;
  aiSummary: Record<string, string> | null;
  answers: Array<{ value: string | null; numericValue: number | null; selectedOptions: string[]; question: { questionNumber: number; text: string; block: { title: string } } }>;
}): string {
  const scoreColor = getScoreColor(data.globalScore);

  const blocksHtml = data.blocks.map((b) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #eee;">
      <span style="font-size:14px;">${b.title}</span>
      <span style="font-weight:700;color:${getScoreColor(b.score)};font-size:18px;">${b.score}</span>
    </div>
  `).join("");

  const p1Findings = data.findings.filter((f) => f.priority === "p1");
  const p2Findings = data.findings.filter((f) => f.priority === "p2");
  const p3Findings = data.findings.filter((f) => f.priority === "p3");

  const findingHtml = (f: typeof data.findings[0]) => `
    <div style="margin-bottom:16px;padding:16px;border-left:4px solid ${f.priority === "p1" ? "#FF4444" : f.priority === "p2" ? "#FFB800" : "#00D084"};background:#f9f9f9;border-radius:4px;">
      <div style="font-weight:600;font-size:14px;margin-bottom:4px;">${f.title}</div>
      ${f.description ? `<div style="font-size:13px;color:#666;margin-bottom:8px;">${f.description}</div>` : ""}
      ${f.impactMoney ? `<div style="font-size:13px;color:#FF4444;">Потери: ~${formatCurrency(f.impactMoney)}</div>` : ""}
      ${f.recommendedActions.length > 0 ? `<ul style="margin:8px 0 0;padding-left:20px;font-size:13px;">${f.recommendedActions.map((a: string) => `<li>${a}</li>`).join("")}</ul>` : ""}
    </div>
  `;

  const answersGrouped: Record<string, string[]> = {};
  for (const a of data.answers) {
    const block = a.question.block.title;
    if (!answersGrouped[block]) answersGrouped[block] = [];
    const val = a.value || a.numericValue?.toString() || a.selectedOptions?.join(", ") || "\u2014";
    answersGrouped[block].push(`<div style="margin-bottom:8px;"><strong>Q${a.question.questionNumber}.</strong> ${a.question.text}<br/><span style="color:#333;">${val}</span></div>`);
  }

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Аудит — ${data.companyName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, sans-serif; color: #1a1a1a; line-height: 1.6; }
  @media print { .page { page-break-after: always; } .no-print { display: none; } }
  .page { padding: 40px; min-height: 100vh; }
  .cover { background: linear-gradient(135deg, #0A0B0D 0%, #1a1b2e 100%); color: white; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; }
  .cover h1 { font-size: 36px; margin-bottom: 16px; }
  .cover .subtitle { font-size: 18px; opacity: 0.8; }
  .cover .meta { margin-top: 40px; font-size: 14px; opacity: 0.6; }
  h2 { font-size: 22px; margin-bottom: 20px; color: #0A0B0D; border-bottom: 2px solid #00D4FF; padding-bottom: 8px; }
  h3 { font-size: 16px; margin: 16px 0 8px; }
  .score-circle { width: 120px; height: 120px; border-radius: 50%; border: 6px solid ${scoreColor}; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: 800; color: ${scoreColor}; margin: 0 auto 16px; }
  .print-btn { position: fixed; top: 20px; right: 20px; padding: 12px 24px; background: #00D4FF; color: #0A0B0D; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px; z-index: 100; }
  .print-btn:hover { opacity: 0.9; }
  .footer-line { text-align: center; font-size: 11px; color: #999; border-top: 1px solid #eee; padding-top: 8px; margin-top: 40px; }
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">Печать / Сохранить PDF</button>

<div class="page cover">
  <div style="font-size:14px;letter-spacing:3px;text-transform:uppercase;opacity:0.6;margin-bottom:40px;">AI Automation Agency</div>
  <h1>Аудит эффективности бизнеса</h1>
  <div class="subtitle">${data.companyName}</div>
  <div class="meta">${data.contactName ? `Контакт: ${data.contactName} | ` : ""}Дата: ${data.date}</div>
</div>

<div class="page">
  <h2>Общий балл эффективности</h2>
  <div class="score-circle">${data.globalScore}</div>
  <p style="text-align:center;font-size:14px;color:#666;">из 100 возможных</p>
  ${data.aiSummary?.global_summary ? `<div style="margin-top:24px;"><h2>Резюме</h2><p style="font-size:14px;white-space:pre-line;">${data.aiSummary.global_summary}</p></div>` : ""}
</div>

<div class="page">
  <h2>Оценки по направлениям</h2>
  <div style="border:1px solid #eee;border-radius:8px;overflow:hidden;">
    ${blocksHtml}
  </div>
</div>

<div class="page">
  <h2>Ключевые находки</h2>
  ${p1Findings.length > 0 ? `<h3 style="color:#FF4444;">Критические (P1)</h3>${p1Findings.map(findingHtml).join("")}` : ""}
  ${p2Findings.length > 0 ? `<h3 style="color:#FFB800;">Важные (P2)</h3>${p2Findings.map(findingHtml).join("")}` : ""}
  ${p3Findings.length > 0 ? `<h3 style="color:#00D084;">Рекомендации (P3)</h3>${p3Findings.map(findingHtml).join("")}` : ""}
</div>

<div class="page">
  <h2>Ответы клиента</h2>
  ${Object.entries(answersGrouped).map(([block, items]) => `<h3>${block}</h3>${items.join("")}`).join("")}
</div>

<div class="page" style="background:linear-gradient(135deg,#0A0B0D,#1a1b2e);color:white;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;">
  <h2 style="color:white;border-color:#00D4FF;">Следующий шаг</h2>
  <p style="font-size:16px;max-width:600px;margin:0 auto;opacity:0.9;">
    ${data.aiSummary?.sales_transition || "Готовы устранить потери и автоматизировать ключевые процессы? Свяжитесь с нами для обсуждения плана внедрения."}
  </p>
  <div style="margin-top:32px;padding:16px 32px;background:#00D4FF;color:#0A0B0D;border-radius:8px;font-weight:700;font-size:16px;">
    Записаться на стратегическую сессию
  </div>
</div>
<div class="footer-line">Конфиденциально — подготовлено AI Automation Agency</div>
</body>
</html>`;
}
