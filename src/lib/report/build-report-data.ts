/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/db/prisma";
import { calculateResults } from "@/lib/calculator/engine";
import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";
import type { AiGenerationResult } from "@/types/ai";
import type { PeriodMode } from "@/types/audit";
import type { CalculatorResults } from "@/types/calculator";
import { buildAutomationRoadmap } from "./automation-roadmap";
import { buildAutomationMap, buildClientImprovementSummary } from "./automation-map";
import type { ReportData } from "./report-types";

export async function buildReportDataFromAuditId(auditId: string): Promise<ReportData | null> {
  const audit = await prisma.audit.findUnique({
    where: { id: auditId },
    include: {
      client: true,
      blocks: { include: { blockTemplate: true }, orderBy: { blockTemplate: { orderIndex: "asc" } } },
      findings: { orderBy: { priority: "asc" } },
      aiOutputs: { where: { type: "global_summary", status: "completed" }, orderBy: { createdAt: "desc" }, take: 1 },
      calculatorInputs: true,
    },
  });

  if (!audit) return null;

  const aiSummary = (audit.aiOutputs[0]?.output as unknown as AiGenerationResult | undefined) ?? null;
  const globalScore =
    audit.blocks.length > 0
      ? Math.round(audit.blocks.reduce((s, b) => s + (b.score || 0), 0) / audit.blocks.length)
      : 0;

  const calcInputs = { ...DEFAULT_CALCULATOR_INPUTS };
  for (const inp of audit.calculatorInputs) {
    if (inp.key in calcInputs) {
      (calcInputs as Record<string, number>)[inp.key] = inp.value;
    }
  }

  let financial: CalculatorResults | null = null;
  try {
    financial = calculateResults(calcInputs, (audit.periodMode || "month") as PeriodMode);
  } catch {
    financial = null;
  }

  const p1Titles = audit.findings.filter((f) => f.priority === "p1").map((f) => f.title);
  const roadmap = buildAutomationRoadmap(aiSummary, p1Titles);
  const roadmapItems = roadmap.flatMap((s) => s.items);

  const findings = audit.findings.map((f) => ({
    type: f.type,
    title: f.title,
    description: f.description,
    priority: f.priority,
    impactMoney: f.impactMoney,
    recommendedActions: f.recommendedActions,
  }));

  const blocks = audit.blocks.map((b) => ({ title: b.blockTemplate.title, score: b.score || 0 }));

  return {
    companyName: audit.client.companyName,
    contactName: audit.client.contactName || "",
    date: new Date(audit.completedAt || audit.createdAt).toLocaleDateString("ru-RU"),
    globalScore,
    blocks,
    findings,
    aiSummary,
    financial,
    roadmap,
    automationMap: buildAutomationMap({
      blocks,
      findings,
      globalScore,
      aiSummary,
      roadmapItems,
    }),
    clientSummary: buildClientImprovementSummary({
      globalScore,
      findings,
      aiSummary,
      financial,
      blocks,
    }),
  };
}

export function buildReportDataFromClientPayload(payload: {
  client?: { companyName?: string; contactName?: string };
  createdAt?: string;
  completedAt?: string | null;
  periodMode?: string;
  blocks?: Array<{ blockTemplate?: { title?: string }; score?: number | null }>;
  findings?: Array<{
    type: string;
    title: string;
    description: string | null;
    priority: string;
    impactMoney: number | null;
    recommendedActions: string[];
  }>;
  aiOutputs?: Array<{ type: string; status: string; output?: unknown }>;
  calculatorInputs?: Array<{ key: string; value: number }>;
}): ReportData {
  const aiOutput = payload.aiOutputs?.find((o) => o.type === "global_summary" && o.status === "completed");
  const aiSummary = (aiOutput?.output as AiGenerationResult | undefined) ?? null;
  const blocks = payload.blocks || [];
  const globalScore =
    blocks.length > 0
      ? Math.round(blocks.reduce((s, b) => s + (b.score || 0), 0) / blocks.length)
      : 0;

  const calcInputs = { ...DEFAULT_CALCULATOR_INPUTS };
  if (Array.isArray(payload.calculatorInputs)) {
    for (const inp of payload.calculatorInputs) {
      if (inp.key in calcInputs) {
        (calcInputs as Record<string, number>)[inp.key] = inp.value;
      }
    }
  }

  let financial: CalculatorResults | null = null;
  try {
    financial = calculateResults(calcInputs, (payload.periodMode || "month") as PeriodMode);
  } catch {
    financial = null;
  }

  const findings = (payload.findings || []).map((f) => ({
    type: f.type,
    title: f.title,
    description: f.description,
    priority: f.priority,
    impactMoney: f.impactMoney,
    recommendedActions: f.recommendedActions,
  }));

  const p1Titles = findings.filter((f) => f.priority === "p1").map((f) => f.title);
  const roadmap = buildAutomationRoadmap(aiSummary, p1Titles);
  const roadmapItems = roadmap.flatMap((s) => s.items);
  const mappedBlocks = blocks.map((b) => ({ title: b.blockTemplate?.title || "—", score: b.score || 0 }));

  return {
    companyName: payload.client?.companyName || "Компания",
    contactName: payload.client?.contactName || "",
    date: new Date(payload.completedAt || payload.createdAt || Date.now()).toLocaleDateString("ru-RU"),
    globalScore,
    blocks: mappedBlocks,
    findings,
    aiSummary,
    financial,
    roadmap,
    automationMap: buildAutomationMap({
      blocks: mappedBlocks,
      findings,
      globalScore,
      aiSummary,
      roadmapItems,
    }),
    clientSummary: buildClientImprovementSummary({
      globalScore,
      findings,
      aiSummary,
      financial,
      blocks: mappedBlocks,
    }),
  };
}
