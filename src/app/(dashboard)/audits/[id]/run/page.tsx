"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuditStore } from "@/stores/audit-store";
import { QuestionField } from "@/components/audit/QuestionField";
import { CalculatorPanel } from "@/components/audit/CalculatorPanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  BarChart3,
  Presentation,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface BlockData {
  id: string;
  blockTemplateId: string;
  score: number | null;
  blockTemplate: {
    id: string;
    slug: string;
    title: string;
    titleEn: string | null;
    description: string | null;
    orderIndex: number;
    questions: QuestionData[];
  };
}

interface QuestionData {
  id: string;
  questionNumber: number;
  text: string;
  helpText: string | null;
  answerType: string;
  required: boolean;
  options: { value: string; label: string }[] | null;
}

export default function AuditRunPage() {
  const params = useParams();
  const router = useRouter();
  const auditId = params.id as string;

  const {
    setAuditId,
    currentBlockIndex,
    setCurrentBlockIndex,
    answers,
    setAnswer,
    setBulkAnswers,
    saveStatus,
    setSaveStatus,
    recalculate,
    setPeriodMode,
  } = useAuditStore();

  const [audit, setAudit] = useState<any>(null);
  const [blocks, setBlocks] = useState<BlockData[]>([]);
  const [loading, setLoading] = useState(true);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  useEffect(() => {
    setAuditId(auditId);
    fetch(`/api/audits/${auditId}`)
      .then((r) => r.json())
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .then((data: any) => {
        setAudit(data);
        setBlocks(data.blocks || []);
        if (data.periodMode) setPeriodMode(data.periodMode);
        if (data.currentBlockIndex) setCurrentBlockIndex(data.currentBlockIndex);

        if (data.answers && data.answers.length > 0) {
          const answerMap: Record<string, any> = {};
          for (const a of data.answers) {
            answerMap[a.questionId] = {
              questionId: a.questionId,
              value: a.value || undefined,
              numericValue: a.numericValue || undefined,
              selectedOptions: a.selectedOptions || [],
              auditorNote: a.auditorNote || undefined,
            };
          }
          setBulkAnswers(answerMap);
        }
        recalculate();
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auditId]);

  const saveAnswers = useCallback(async () => {
    const currentAnswers = answersRef.current;
    const toSave = Object.values(currentAnswers).map((a: any) => ({
      questionId: a.questionId,
      value: a.value || null,
      numericValue: a.numericValue ?? null,
      selectedOptions: a.selectedOptions || [],
      auditorNote: a.auditorNote || null,
    }));

    if (toSave.length === 0) return;

    setSaveStatus("saving");
    try {
      await fetch(`/api/audits/${auditId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: toSave }),
      });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [auditId, setSaveStatus]);

  const debouncedSave = useCallback(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(saveAnswers, 1500);
  }, [saveAnswers]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (saveTimerRef.current) {
        saveAnswers();
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [saveAnswers]);

  const handleAnswerChange = (questionId: string, data: { value?: string; numericValue?: number; selectedOptions?: string[] }) => {
    setAnswer(questionId, { questionId, ...data });
    debouncedSave();
  };

  const handleNoteChange = (questionId: string, note: string) => {
    const existing = answers[questionId] || { questionId };
    setAnswer(questionId, { ...existing, auditorNote: note });
    debouncedSave();
  };

  const navigateBlock = async (direction: number) => {
    await saveAnswers();
    const newIndex = Math.max(0, Math.min(blocks.length - 1, currentBlockIndex + direction));
    setCurrentBlockIndex(newIndex);
    await fetch(`/api/audits/${auditId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentBlockIndex: newIndex }),
    });
  };

  const handleComplete = async () => {
    await saveAnswers();
    await fetch(`/api/audits/${auditId}/score`, { method: "POST" });
    await fetch(`/api/audits/${auditId}/findings`, { method: "POST" });
    await fetch(`/api/audits/${auditId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    });
    router.push(`/audits/${auditId}/results`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const currentBlock = blocks[currentBlockIndex];
  if (!currentBlock) return null;

  const totalQuestions = blocks.reduce((s, b) => s + b.blockTemplate.questions.length, 0);
  const answeredCount = Object.values(answers).filter(
    (a) => a.value || a.numericValue !== undefined || (a.selectedOptions && a.selectedOptions.length > 0)
  ).length;
  const progress = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  const blockQuestionIds = currentBlock.blockTemplate.questions.map((q) => q.id);
  const blockAnswered = blockQuestionIds.filter((id) => {
    const a = answers[id];
    return a && (a.value || a.numericValue !== undefined || (a.selectedOptions && a.selectedOptions.length > 0));
  }).length;

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="h-14 border-b border-border/40 flex items-center justify-between px-4 bg-background/95 backdrop-blur-sm z-10 flex-shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}`)}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Назад
          </Button>
          <div className="h-5 w-px bg-border" />
          <span className="text-sm font-medium truncate max-w-xs">
            {audit?.client?.companyName}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Progress value={progress} className="w-24 h-1.5" />
            <span>{Math.round(progress)}%</span>
          </div>

          <div className="flex items-center gap-1.5">
            {saveStatus === "saving" && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
            {saveStatus === "saved" && <CheckCircle2 className="h-3.5 w-3.5 text-chart-high" />}
            {saveStatus === "error" && <AlertCircle className="h-3.5 w-3.5 text-destructive" />}
            <span className="text-xs text-muted-foreground">
              {saveStatus === "saving" ? "Сохранение..." : saveStatus === "saved" ? "Сохранено" : saveStatus === "error" ? "Ошибка" : ""}
            </span>
          </div>

          <div className="h-5 w-px bg-border" />

          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}/presentation`)}>
            <Presentation className="h-4 w-4 mr-1" />
            Презентация
          </Button>

          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}/results`)}>
            <BarChart3 className="h-4 w-4 mr-1" />
            Результаты
          </Button>
        </div>
      </header>

      {/* Main 3-column layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar — Block navigation */}
        <aside className="w-60 border-r border-border/40 overflow-y-auto scrollbar-thin flex-shrink-0">
          <div className="p-3 space-y-1">
            {blocks.map((block, idx) => {
              const qIds = block.blockTemplate.questions.map((q) => q.id);
              const answered = qIds.filter((id) => {
                const a = answers[id];
                return a && (a.value || a.numericValue !== undefined || (a.selectedOptions && a.selectedOptions.length > 0));
              }).length;
              const total = qIds.length;
              const isComplete = answered === total && total > 0;

              return (
                <button
                  key={block.id}
                  onClick={() => {
                    saveAnswers();
                    setCurrentBlockIndex(idx);
                  }}
                  className={cn(
                    "w-full text-left rounded-lg px-3 py-2.5 transition-colors text-sm",
                    idx === currentBlockIndex
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium truncate text-xs">
                      {idx + 1}. {block.blockTemplate.title}
                    </span>
                    {isComplete && <Check className="h-3.5 w-3.5 text-chart-high flex-shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress value={(answered / total) * 100} className="h-1 flex-1" />
                    <span className="text-[10px] text-muted-foreground">{answered}/{total}</span>
                  </div>
                  {block.score !== null && (
                    <Badge
                      variant={block.score < 40 ? "critical" : block.score < 60 ? "warning" : block.score < 80 ? "secondary" : "success"}
                      className="mt-1 text-[10px]"
                    >
                      {block.score}/100
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center pane — Questions */}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="max-w-2xl mx-auto px-6 py-6">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="text-xs">
                  Блок {currentBlockIndex + 1} из {blocks.length}
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {blockAnswered}/{currentBlock.blockTemplate.questions.length} ответов
                </Badge>
              </div>
              <h2 className="font-display text-xl font-bold mt-2">
                {currentBlock.blockTemplate.title}
              </h2>
              {currentBlock.blockTemplate.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {currentBlock.blockTemplate.description}
                </p>
              )}
            </div>

            <div className="divide-y divide-border/40">
              {currentBlock.blockTemplate.questions.map((question) => {
                const answer = answers[question.id] || {};
                return (
                  <QuestionField
                    key={question.id}
                    question={question}
                    value={answer.value}
                    numericValue={answer.numericValue}
                    selectedOptions={answer.selectedOptions}
                    auditorNote={answer.auditorNote}
                    onChange={(data) => handleAnswerChange(question.id, data)}
                    onNoteChange={(note) => handleNoteChange(question.id, note)}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between mt-8 pb-8">
              <Button
                variant="outline"
                onClick={() => navigateBlock(-1)}
                disabled={currentBlockIndex === 0}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Предыдущий блок
              </Button>

              {currentBlockIndex < blocks.length - 1 ? (
                <Button onClick={() => navigateBlock(1)}>
                  Следующий блок
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button onClick={handleComplete} className="bg-chart-high hover:bg-chart-high/90 text-white">
                  <Check className="h-4 w-4 mr-1" />
                  Завершить аудит
                </Button>
              )}
            </div>
          </div>
        </main>

        {/* Right pane — Calculator */}
        <aside className="w-80 border-l border-border/40 overflow-y-auto scrollbar-thin flex-shrink-0 p-4">
          <CalculatorPanel />
        </aside>
      </div>
    </div>
  );
}
