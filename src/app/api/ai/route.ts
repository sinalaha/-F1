import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { v4 as uuid } from "uuid";
import { generateWithOllama, isOllamaAvailable } from "@/lib/ai/client";
import { buildGlobalSummaryPrompt } from "@/lib/ai/prompts";
import {
  aiResultMatchesLocale,
  buildLocaleCorrectionPrompt,
} from "@/lib/ai/locale";
import { aiGenerationResultSchema, parseAiJsonResponse, generateFallbackSummary } from "@/lib/ai/schema";
import { AiContext } from "@/types/ai";
import { PeriodMode } from "@/types/audit";
import { calculateResults } from "@/lib/calculator/engine";
import { deriveInputsFromAnswers } from "@/lib/calculator/formulas";
import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";
import { CalculatorInputs } from "@/types/calculator";
import { AuditAnswerData } from "@/types/audit";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { auditId, type = "global_summary" } = body;

  if (!auditId) return NextResponse.json({ error: "auditId required" }, { status: 400 });

  const audit = await prisma.audit.findUnique({
    where: { id: auditId },
    include: {
      client: true,
      answers: { include: { question: { include: { block: true } } } },
      blocks: { include: { blockTemplate: true } },
      calculatorInputs: true,
      findings: { orderBy: { priority: "asc" }, take: 10 },
    },
  });

  if (!audit) return NextResponse.json({ error: "Audit not found" }, { status: 404 });

  try {
    await prisma.audit.update({ where: { id: auditId }, data: { aiSummaryStatus: "pending" } });

  const answersMap: Record<string, AuditAnswerData> = {};
  const answersSummary: Record<string, string> = {};

  for (const a of audit.answers) {
    answersMap[a.questionId] = {
      questionId: a.questionId,
      value: a.value || undefined,
      numericValue: a.numericValue || undefined,
      selectedOptions: a.selectedOptions,
    };
    const blockTitle = a.question.block.title;
    if (!answersSummary[blockTitle]) answersSummary[blockTitle] = "";
    const answerText = a.value || a.numericValue?.toString() || a.selectedOptions?.join(", ") || "";
    if (answerText) answersSummary[blockTitle] += `Q${a.question.questionNumber}: ${answerText}. `;
  }

  const inputsFromDb: Record<string, number> = {};
  for (const inp of audit.calculatorInputs) {
    inputsFromDb[inp.key] = inp.value;
  }
  const derived = deriveInputsFromAnswers(answersMap, inputsFromDb);
  const mergedInputs = { ...DEFAULT_CALCULATOR_INPUTS, ...derived, ...inputsFromDb } as CalculatorInputs;
  const calcResults = calculateResults(mergedInputs, audit.periodMode as PeriodMode);

  const blockScores: Record<string, number> = {};
  const riskFlags: string[] = [];
  for (const block of audit.blocks) {
    blockScores[block.blockTemplate.title] = block.score || 0;
    if (block.riskLevel === "critical" || block.riskLevel === "high") {
      riskFlags.push(block.blockTemplate.scoreDimension);
    }
  }

  const globalScore = audit.blocks.length > 0
    ? Math.round(audit.blocks.reduce((s, b) => s + (b.score || 0), 0) / audit.blocks.length)
    : 0;

  const context: AiContext = {
    client: { company: audit.client.companyName, industry: audit.client.industry },
    global_score: globalScore,
    block_scores: blockScores,
    top_risk_flags: riskFlags,
    key_findings: audit.findings.map((f) => ({
      type: f.type,
      title: f.title,
      priority: f.priority,
      impactMoney: f.impactMoney,
    })),
    calculator_summary: {
      total_estimated_loss_period: calcResults.total_estimated_loss,
      automation_saving_base_year:
        calcResults.months_in_period > 0
          ? calcResults.automation_saving_base * (12 / calcResults.months_in_period)
          : calcResults.automation_saving_base,
      cost_of_inaction_year: calcResults.cost_of_inaction_year,
    },
    answers_summary: answersSummary,
  };

  const startTime = Date.now();
  let outputData;

  const available = await isOllamaAvailable();

  if (available && type === "global_summary") {
    const prompt = buildGlobalSummaryPrompt(context);
    try {
      let raw = await generateWithOllama(prompt.system, prompt.user, {
        maxRetries: 2,
        temperature: 0.35,
      });
      let parsed = parseAiJsonResponse(raw, aiGenerationResultSchema);
      if (parsed.success && !aiResultMatchesLocale(parsed.data)) {
        const fix = buildLocaleCorrectionPrompt(JSON.stringify(parsed.data));
        raw = await generateWithOllama(fix.system, fix.user, {
          maxRetries: 1,
          temperature: 0.2,
        });
        parsed = parseAiJsonResponse(raw, aiGenerationResultSchema);
      }
      if (parsed.success) {
        outputData = parsed.data;
      } else {
        outputData = generateFallbackSummary({
          companyName: audit.client.companyName,
          globalScore,
          topProblems: audit.findings.slice(0, 3).map((f) => f.title),
          totalLoss: calcResults.total_estimated_loss,
          automationSaving: calcResults.automation_saving_base * (12 / calcResults.months_in_period),
        });
      }
    } catch {
      outputData = generateFallbackSummary({
        companyName: audit.client.companyName,
        globalScore,
        topProblems: audit.findings.slice(0, 3).map((f) => f.title),
        totalLoss: calcResults.total_estimated_loss,
        automationSaving: calcResults.automation_saving_base * (12 / calcResults.months_in_period),
      });
    }
  } else {
    outputData = generateFallbackSummary({
      companyName: audit.client.companyName,
      globalScore,
      topProblems: audit.findings.slice(0, 3).map((f) => f.title),
      totalLoss: calcResults.total_estimated_loss,
      automationSaving: calcResults.automation_saving_base * (12 / calcResults.months_in_period),
    });
  }

  const aiOutput = await prisma.aiOutput.create({
    data: {
      id: uuid(),
      auditId,
      type,
      model: process.env.OLLAMA_MODEL || "llama3",
      output: outputData as object,
      status: "completed",
      durationMs: Date.now() - startTime,
    },
  });

    await prisma.audit.update({ where: { id: auditId }, data: { aiSummaryStatus: "ready" } });

    return NextResponse.json(aiOutput);
  } catch (e) {
    console.error("[POST /api/ai]", e);
    await prisma.audit.update({ where: { id: auditId }, data: { aiSummaryStatus: "error" } }).catch(() => {});
    const message =
      e instanceof Error ? e.message : "Ошибка при генерации AI-анализа";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
