"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuditStore } from "@/stores/audit-store";
import { QuestionField } from "@/components/audit/QuestionField";
import { CalculatorPanel } from "@/components/audit/CalculatorPanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { computeAuditScores } from "@/lib/scoring/compute-audit-scores";
import { hasAnswerData } from "@/lib/scoring/answer-keys";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  BarChart3,
  Presentation,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Target,
  Users,
  MessageSquare,
  TrendingUp,
  Settings,
  Megaphone,
  Calculator,
  PieChart,
  Layers,
  Gauge,
} from "lucide-react";

const BLOCK_ICONS: Record<string, React.ElementType> = {
  leads: Target,
  sales: TrendingUp,
  clients: Users,
  communication: MessageSquare,
  operations: Settings,
  marketing: Megaphone,
  analytics: PieChart,
  scaling: Layers,
  default: Gauge,
};

function getBlockIcon(slug: string): React.ElementType {
  for (const key of Object.keys(BLOCK_ICONS)) {
    if (slug.toLowerCase().includes(key)) return BLOCK_ICONS[key];
  }
  return BLOCK_ICONS.default;
}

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
    scoreDimension: string;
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
  const [mobileTab, setMobileTab] = useState<"questions" | "calculator">("questions");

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
    const scoreRes = await fetch(`/api/audits/${auditId}/score`, { method: "POST" });
    if (!scoreRes.ok) {
      window.alert(
        "Не удалось рассчитать итоговые оценки (ошибка сервера). Откройте раздел «Результаты» — оценки подтянутся автоматически, либо проверьте лог Next.js."
      );
      return;
    }
    const findingsRes = await fetch(`/api/audits/${auditId}/findings`, { method: "POST" });
    if (!findingsRes.ok) {
      window.alert(
        "Оценки сохранены, но не удалось собрать автоматические выводы. Вы всё равно можете открыть результаты и нажать «Сгенерировать анализ»."
      );
    }
    await fetch(`/api/audits/${auditId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "completed" }),
    });
    router.push(`/audits/${auditId}/results`);
  };

  const liveScores = useMemo(() => {
    if (blocks.length === 0) return { globalScore: null as number | null, byBlockId: {} as Record<string, number> };

    const scoringBlocks = blocks.map((block) => ({
      id: block.id,
      slug: block.blockTemplate.slug,
      scoreDimension: block.blockTemplate.scoreDimension,
      questions: block.blockTemplate.questions.map((q) => ({
        id: q.id,
        questionNumber: q.questionNumber,
      })),
      manualAdjustment: 0,
    }));

    const result = computeAuditScores(scoringBlocks, answers);
    const hasAnyAnswer = Object.values(answers).some(hasAnswerData);

    return {
      globalScore: hasAnyAnswer ? result.globalScore : null,
      byBlockId: result.byBlockId,
    };
  }, [blocks, answers]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Загрузка аудита...</span>
        </div>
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
      <header className="h-12 border-b border-[hsl(var(--color-border)/0.3)] flex items-center justify-between px-4 glass-panel z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}`)} className="gap-1">
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Назад</span>
          </Button>
          <div className="h-4 w-px bg-[hsl(var(--color-border)/0.4)]" />
          <div className="flex items-center gap-2">
            <span className="text-primary font-bold text-sm">AI</span>
            <span className="font-semibold text-sm">Delivery</span>
            <span className="text-muted-foreground text-xs">/</span>
            <span className="text-xs text-muted-foreground hidden sm:inline">Аудит</span>
          </div>
          <div className="h-4 w-px bg-[hsl(var(--color-border)/0.4)] hidden sm:block" />
          <span className="text-sm font-medium truncate max-w-[200px] hidden sm:inline">
            {audit?.client?.companyName}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {liveScores.globalScore !== null && (
            <Badge
              variant={
                liveScores.globalScore < 40
                  ? "critical"
                  : liveScores.globalScore < 60
                    ? "warning"
                    : liveScores.globalScore < 80
                      ? "secondary"
                      : "success"
              }
              className="text-[11px] font-mono hidden sm:inline-flex"
            >
              {liveScores.globalScore}/100
            </Badge>
          )}
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Progress value={progress} className="w-16 sm:w-24 h-1" />
            <span className="font-mono text-[11px]">{Math.round(progress)}%</span>
          </div>

          <div className="flex items-center gap-1.5">
            {saveStatus === "saving" && <div className="h-2 w-2 rounded-full bg-status-yellow animate-save-pulse" />}
            {saveStatus === "saved" && <CheckCircle2 className="h-3.5 w-3.5 text-status-green" />}
            {saveStatus === "error" && <AlertCircle className="h-3.5 w-3.5 text-destructive" />}
            <span className="text-[11px] text-muted-foreground hidden sm:inline">
              {saveStatus === "saving" ? "Сохранение..." : saveStatus === "saved" ? "Сохранено" : saveStatus === "error" ? "Ошибка" : ""}
            </span>
          </div>

          <div className="h-4 w-px bg-[hsl(var(--color-border)/0.4)] hidden md:block" />

          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}/calculator`)} className="gap-1 hidden md:inline-flex">
            <Calculator className="h-4 w-4" />
            <span className="hidden lg:inline">Модель</span>
          </Button>

          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}/presentation`)} className="gap-1 hidden md:inline-flex">
            <Presentation className="h-4 w-4" />
            <span className="hidden lg:inline">Презентация</span>
          </Button>

          <Button variant="ghost" size="sm" onClick={() => router.push(`/audits/${auditId}/results`)} className="gap-1">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden lg:inline">Итоги</span>
          </Button>
        </div>
      </header>

      {/* Mobile tabs */}
      <div className="flex border-b border-[hsl(var(--color-border)/0.3)] lg:hidden flex-shrink-0">
        <button
          onClick={() => setMobileTab("questions")}
          className={cn(
            "flex-1 py-2.5 text-xs font-medium text-center transition-colors",
            mobileTab === "questions"
              ? "text-primary border-b-2 border-primary"
              : "text-muted-foreground"
          )}
        >
          Вопросы
        </button>
        <button
          onClick={() => setMobileTab("calculator")}
          className={cn(
            "flex-1 py-2.5 text-xs font-medium text-center transition-colors",
            mobileTab === "calculator"
              ? "text-primary border-b-2 border-primary"
              : "text-muted-foreground"
          )}
        >
          Калькулятор
        </button>
      </div>

      {/* Main 3-column layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar — Block navigation */}
        <aside className="w-56 border-r border-[hsl(var(--color-border)/0.3)] overflow-y-auto scrollbar-thin flex-shrink-0 hidden md:block">
          <div className="p-2.5 space-y-0.5">
            {blocks.map((block, idx) => {
              const qIds = block.blockTemplate.questions.map((q) => q.id);
              const answered = qIds.filter((id) => {
                const a = answers[id];
                return a && (a.value || a.numericValue !== undefined || (a.selectedOptions && a.selectedOptions.length > 0));
              }).length;
              const total = qIds.length;
              const isComplete = answered === total && total > 0;
              const isActive = idx === currentBlockIndex;
              const BlockIcon = getBlockIcon(block.blockTemplate.slug);
              const blockScore = answered > 0 ? liveScores.byBlockId[block.id] : null;

              return (
                <button
                  key={block.id}
                  onClick={() => {
                    saveAnswers();
                    setCurrentBlockIndex(idx);
                  }}
                  className={cn(
                    "w-full text-left rounded-lg px-3 py-2.5 transition-all text-sm group relative",
                    isActive
                      ? "bg-primary/8 border border-primary/20"
                      : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--color-bg-elevated))] border border-transparent"
                  )}
                >
                  {isActive && (
                    <div className="absolute left-0 top-2 bottom-2 w-0.5 bg-primary rounded-full" />
                  )}
                  <div className="flex items-center gap-2 mb-1.5">
                    <BlockIcon className={cn("h-3.5 w-3.5 flex-shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                    <span className={cn("font-medium truncate text-xs", isActive && "text-foreground")}>
                      {block.blockTemplate.title}
                    </span>
                    {isComplete && <Check className="h-3 w-3 text-status-green flex-shrink-0 ml-auto" />}
                  </div>
                  <div className="flex items-center gap-2 ml-5">
                    <Progress value={(answered / total) * 100} className="h-0.5 flex-1" />
                    <span className="text-[10px] text-muted-foreground font-mono">{answered}/{total}</span>
                  </div>
                  {blockScore !== null && blockScore !== undefined && (
                    <div className="ml-5 mt-1">
                      <Badge
                        variant={blockScore < 40 ? "critical" : blockScore < 60 ? "warning" : blockScore < 80 ? "secondary" : "success"}
                        className="text-[10px] py-0"
                      >
                        {blockScore}/100
                      </Badge>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center pane — Questions */}
        <main className={cn(
          "flex-1 overflow-y-auto scrollbar-thin",
          mobileTab !== "questions" && "hidden lg:block"
        )}>
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Badge variant="outline" className="text-[11px] font-mono">
                  Блок {currentBlockIndex + 1} из {blocks.length}
                </Badge>
                <Badge variant="outline" className="text-[11px] font-mono">
                  {blockAnswered}/{currentBlock.blockTemplate.questions.length} ответов
                </Badge>
                {liveScores.byBlockId[currentBlock.id] !== undefined && blockAnswered > 0 && (
                  <Badge
                    variant={
                      liveScores.byBlockId[currentBlock.id] < 40
                        ? "critical"
                        : liveScores.byBlockId[currentBlock.id] < 60
                          ? "warning"
                          : liveScores.byBlockId[currentBlock.id] < 80
                            ? "secondary"
                            : "success"
                    }
                    className="text-[11px] font-mono"
                  >
                    Балл блока: {liveScores.byBlockId[currentBlock.id]}/100
                  </Badge>
                )}
              </div>
              <h2 className="text-xl font-bold mt-2">
                {currentBlock.blockTemplate.title}
              </h2>
              {currentBlock.blockTemplate.description && (
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  {currentBlock.blockTemplate.description}
                </p>
              )}
            </div>

            <div className="space-y-0">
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

            {currentBlock.blockTemplate.questions.length === 0 && (
              <div className="text-center py-16">
                <div className="h-12 w-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                  <Target className="h-6 w-6 text-primary" />
                </div>
                <p className="text-muted-foreground text-sm">В этом блоке пока нет вопросов</p>
              </div>
            )}

            <div className="flex items-center justify-between mt-8 pb-8">
              <Button
                variant="outline"
                onClick={() => navigateBlock(-1)}
                disabled={currentBlockIndex === 0}
                className="gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Предыдущий
              </Button>

              {currentBlockIndex < blocks.length - 1 ? (
                <Button onClick={() => navigateBlock(1)} className="gap-1">
                  Следующий
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleComplete} className="bg-status-green hover:bg-status-green/85 text-white gap-1">
                  <Check className="h-4 w-4" />
                  Завершить аудит
                </Button>
              )}
            </div>
          </div>
        </main>

        {/* Right pane — Calculator */}
        <aside className={cn(
          "w-80 border-l border-[hsl(var(--color-border)/0.3)] overflow-y-auto scrollbar-thin flex-shrink-0 p-4 bg-[hsl(var(--color-bg-panel)/0.5)]",
          mobileTab !== "calculator" && "hidden lg:block"
        )}>
          <CalculatorPanel />
        </aside>
      </div>
    </div>
  );
}
