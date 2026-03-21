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

function getScoreLabel(score: number): string {
  if (score < 40) return "Критический";
  if (score < 60) return "Низкая эффективность";
  if (score < 80) return "Средний уровень";
  return "Высокая зрелость";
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
  const scoreLabel = getScoreLabel(data.globalScore);

  const blocksHtml = data.blocks.map((b) => `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid #E8E8EA;">
      <span style="font-size:14px;color:#333;">${b.title}</span>
      <div style="display:flex;align-items:center;gap:12px;">
        <div style="width:120px;height:4px;background:#F0F0F2;border-radius:2px;overflow:hidden;">
          <div style="width:${b.score}%;height:100%;background:${getScoreColor(b.score)};border-radius:2px;"></div>
        </div>
        <span style="font-weight:700;color:${getScoreColor(b.score)};font-size:18px;font-family:'JetBrains Mono',monospace;min-width:32px;text-align:right;">${b.score}</span>
      </div>
    </div>
  `).join("");

  const p1Findings = data.findings.filter((f) => f.priority === "p1");
  const p2Findings = data.findings.filter((f) => f.priority === "p2");
  const p3Findings = data.findings.filter((f) => f.priority === "p3");

  const priorityColor = (p: string) => p === "p1" ? "#FF4444" : p === "p2" ? "#FFB800" : "#888";

  const findingHtml = (f: typeof data.findings[0]) => `
    <div style="margin-bottom:16px;padding:16px 20px;border-left:3px solid ${priorityColor(f.priority)};background:#FAFAFA;border-radius:0 6px 6px 0;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;">
        <div style="font-weight:600;font-size:14px;color:#1a1a1a;">${f.title}</div>
        ${f.impactMoney ? `<span style="font-size:12px;font-weight:600;color:#FF4444;background:#FF44440D;padding:2px 8px;border-radius:10px;white-space:nowrap;font-family:'JetBrains Mono',monospace;">~${formatCurrency(f.impactMoney)}</span>` : ""}
      </div>
      ${f.description ? `<div style="font-size:13px;color:#666;line-height:1.5;margin-bottom:8px;">${f.description}</div>` : ""}
      ${f.recommendedActions.length > 0 ? `<ul style="margin:8px 0 0;padding-left:18px;font-size:13px;color:#555;line-height:1.6;">${f.recommendedActions.map((a: string) => `<li style="margin-bottom:4px;">${a}</li>`).join("")}</ul>` : ""}
    </div>
  `;

  const answersGrouped: Record<string, string[]> = {};
  for (const a of data.answers) {
    const block = a.question.block.title;
    if (!answersGrouped[block]) answersGrouped[block] = [];
    const val = a.value || a.numericValue?.toString() || a.selectedOptions?.join(", ") || "\u2014";
    answersGrouped[block].push(`<div style="margin-bottom:10px;padding:8px 0;border-bottom:1px solid #F0F0F2;"><span style="font-weight:500;color:#333;font-size:13px;">Q${a.question.questionNumber}.</span> <span style="color:#555;font-size:13px;">${a.question.text}</span><br/><span style="color:#1a1a1a;font-size:13px;">${val}</span></div>`);
  }

  const pageFooter = `<div style="text-align:center;font-size:10px;color:#999;border-top:1px solid #E8E8EA;padding-top:10px;margin-top:40px;">Подготовлено AI Delivery &middot; ai-delivery.shop &middot; Конфиденциально</div>`;

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Аудит — ${data.companyName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, sans-serif; color: #1a1a1a; line-height: 1.6; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @media print { .page { page-break-after: always; } .no-print { display: none; } @page { margin: 0; } }
  .page { padding: 48px; min-height: 100vh; }
  .cover { background: linear-gradient(145deg, #050505 0%, #0c0a12 45%, #120f1a 100%); color: white; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; position: relative; overflow: hidden; }
  .cover::before { content: ''; position: absolute; top: -50%; left: -50%; width: 200%; height: 200%; background: radial-gradient(circle at 30% 50%, rgba(139,92,246,0.12) 0%, transparent 55%); }
  .cover h1 { font-size: 38px; font-weight: 700; margin-bottom: 16px; position: relative; letter-spacing: -0.5px; }
  .cover .subtitle { font-size: 20px; opacity: 0.7; position: relative; }
  .cover .meta { margin-top: 48px; font-size: 13px; opacity: 0.4; position: relative; }
  .cover .brand { font-size: 14px; letter-spacing: 4px; text-transform: uppercase; margin-bottom: 48px; position: relative; }
  .cover .brand span { color: #8B5CF6; }
  .cover .accent-line { width: 60px; height: 3px; background: #8B5CF6; border-radius: 2px; margin: 32px auto 0; position: relative; }
  h2 { font-size: 20px; font-weight: 600; margin-bottom: 20px; color: #1a1a1a; padding-bottom: 10px; border-bottom: 2px solid #8B5CF6; }
  h3 { font-size: 15px; font-weight: 600; margin: 20px 0 10px; }
  .score-container { text-align: center; margin: 32px 0; }
  .score-circle { width: 140px; height: 140px; border-radius: 50%; border: 5px solid ${scoreColor}; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0 auto 16px; }
  .score-value { font-size: 42px; font-weight: 800; color: ${scoreColor}; font-family: 'JetBrains Mono', monospace; line-height: 1; }
  .score-sub { font-size: 11px; color: #999; margin-top: 4px; }
  .score-label { font-size: 16px; font-weight: 500; color: ${scoreColor}; }
  .print-btn { position: fixed; top: 20px; right: 20px; padding: 12px 28px; background: #8B5CF6; color: #FFFFFF; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 14px; z-index: 100; font-family: 'Inter', sans-serif; }
  .print-btn:hover { opacity: 0.9; }
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">Печать / Сохранить PDF</button>

<!-- Cover -->
<div class="page cover">
  <div class="brand"><span>AI</span> DELIVERY</div>
  <h1>Аудит эффективности бизнеса</h1>
  <div class="subtitle">${data.companyName}</div>
  <div class="accent-line"></div>
  <div class="meta">${data.contactName ? `${data.contactName} &middot; ` : ""}${data.date}</div>
</div>

<!-- Score -->
<div class="page">
  <h2>Общий балл эффективности</h2>
  <div class="score-container">
    <div class="score-circle">
      <div class="score-value">${data.globalScore}</div>
      <div class="score-sub">из 100</div>
    </div>
    <div class="score-label">${scoreLabel}</div>
  </div>
  ${data.aiSummary?.global_summary ? `<div style="margin-top:32px;"><h2>Резюме</h2><p style="font-size:14px;white-space:pre-line;color:#444;line-height:1.7;">${data.aiSummary.global_summary}</p></div>` : ""}
  ${pageFooter}
</div>

<!-- Blocks -->
<div class="page">
  <h2>Оценки по направлениям</h2>
  <div style="border:1px solid #E8E8EA;border-radius:10px;overflow:hidden;">
    ${blocksHtml}
  </div>
  ${pageFooter}
</div>

<!-- Findings -->
<div class="page">
  <h2>Ключевые находки</h2>
  ${p1Findings.length > 0 ? `<h3 style="color:#FF4444;">&#9888; Критические (P1)</h3>${p1Findings.map(findingHtml).join("")}` : ""}
  ${p2Findings.length > 0 ? `<h3 style="color:#FFB800;">&#9889; Важные (P2)</h3>${p2Findings.map(findingHtml).join("")}` : ""}
  ${p3Findings.length > 0 ? `<h3 style="color:#888;">&#10004; Рекомендации (P3)</h3>${p3Findings.map(findingHtml).join("")}` : ""}
  ${pageFooter}
</div>

<!-- Answers -->
<div class="page">
  <h2>Ответы клиента</h2>
  ${Object.entries(answersGrouped).map(([block, items]) => `<h3 style="color:#333;border-bottom:1px solid #E8E8EA;padding-bottom:6px;">${block}</h3>${items.join("")}`).join("")}
  ${pageFooter}
</div>

<!-- CTA -->
<div class="page" style="background:linear-gradient(145deg,#050505 0%,#0c0a12 45%,#120f1a 100%);color:white;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;position:relative;overflow:hidden;">
  <div style="position:absolute;top:-50%;left:-50%;width:200%;height:200%;background:radial-gradient(circle at 70% 50%,rgba(139,92,246,0.12) 0%,transparent 55%);"></div>
  <div style="position:relative;">
    <div style="font-size:13px;letter-spacing:4px;text-transform:uppercase;margin-bottom:32px;"><span style="color:#8B5CF6;">AI</span> DELIVERY</div>
    <h2 style="color:white;border-color:#8B5CF6;font-size:28px;">Следующий шаг: внедрение</h2>
    <p style="font-size:16px;max-width:500px;margin:16px auto 0;opacity:0.7;line-height:1.7;">
      ${data.aiSummary?.sales_transition || "Мы выявили потери и показали точки автоматизации. Свяжитесь с нами для обсуждения плана внедрения."}
    </p>
    <div style="margin-top:40px;padding:14px 40px;background:#8B5CF6;color:#FFFFFF;border-radius:10px;font-weight:700;font-size:16px;display:inline-block;">
      Обсудить внедрение &rarr;
    </div>
    <div style="margin-top:24px;font-size:12px;opacity:0.3;">ai-delivery.shop</div>
  </div>
</div>
</body>
</html>`;
}
