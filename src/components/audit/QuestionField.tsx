"use client";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface QuestionFieldProps {
  question: {
    id: string;
    questionNumber: number;
    text: string;
    helpText: string | null;
    answerType: string;
    required: boolean;
    options: { value: string; label: string }[] | null;
  };
  value?: string;
  numericValue?: number;
  selectedOptions?: string[];
  auditorNote?: string;
  onChange: (data: {
    value?: string;
    numericValue?: number;
    selectedOptions?: string[];
  }) => void;
  onNoteChange: (note: string) => void;
}

export function QuestionField({
  question,
  value,
  numericValue,
  selectedOptions = [],
  auditorNote,
  onChange,
  onNoteChange,
}: QuestionFieldProps) {
  const renderField = () => {
    switch (question.answerType) {
      case "text":
        return (
          <Input
            value={value || ""}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder="Введите ответ..."
          />
        );

      case "textarea":
        return (
          <Textarea
            value={value || ""}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder="Опишите подробно..."
            rows={4}
          />
        );

      case "number":
        return (
          <Input
            type="number"
            value={numericValue ?? ""}
            onChange={(e) => onChange({ numericValue: e.target.value ? Number(e.target.value) : undefined })}
            placeholder="0"
          />
        );

      case "currency":
        return (
          <div className="relative">
            <Input
              type="number"
              value={numericValue ?? ""}
              onChange={(e) => onChange({ numericValue: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="0"
              className="pr-8"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">₽</span>
          </div>
        );

      case "percent":
        return (
          <div className="relative">
            <Input
              type="number"
              min={0}
              max={100}
              value={numericValue ?? ""}
              onChange={(e) => onChange({ numericValue: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="0"
              className="pr-8"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
          </div>
        );

      case "duration_minutes":
        return (
          <div className="relative">
            <Input
              type="number"
              value={numericValue ?? ""}
              onChange={(e) => onChange({ numericValue: e.target.value ? Number(e.target.value) : undefined })}
              placeholder="0"
              className="pr-12"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">мин</span>
          </div>
        );

      case "scale_1_5":
      case "scale_1_10": {
        const max = question.answerType === "scale_1_5" ? 5 : 10;
        const current = numericValue || 0;
        return (
          <div className="flex gap-2">
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onChange({ numericValue: n, value: String(n) })}
                className={cn(
                  "h-10 w-10 rounded-lg text-sm font-medium transition-all",
                  current === n
                    ? "bg-primary text-primary-foreground scale-110"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {n}
              </button>
            ))}
          </div>
        );
      }

      case "boolean":
        return (
          <div className="flex gap-3">
            {[
              { v: "true", label: "Да" },
              { v: "false", label: "Нет" },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => onChange({ value: opt.v })}
                className={cn(
                  "px-6 py-2 rounded-lg text-sm font-medium transition-colors",
                  value === opt.v
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        );

      case "single_select":
        return (
          <div className="space-y-2">
            {(question.options || []).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ value: opt.value })}
                className={cn(
                  "w-full text-left px-4 py-3 rounded-lg text-sm transition-colors border",
                  value === opt.value
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-secondary/50"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        );

      case "multi_select":
        return (
          <div className="space-y-2">
            {(question.options || []).map((opt) => {
              const isSelected = selectedOptions.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const next = isSelected
                      ? selectedOptions.filter((v) => v !== opt.value)
                      : [...selectedOptions, opt.value];
                    onChange({ selectedOptions: next });
                  }}
                  className={cn(
                    "w-full text-left px-4 py-3 rounded-lg text-sm transition-colors border",
                    isSelected
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary/50"
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className={cn(
                      "h-4 w-4 rounded border flex items-center justify-center text-xs",
                      isSelected ? "bg-primary border-primary text-primary-foreground" : "border-input"
                    )}>
                      {isSelected && "✓"}
                    </span>
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        );

      default:
        return (
          <Input
            value={value || ""}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder="Введите ответ..."
          />
        );
    }
  };

  return (
    <div className="py-5 border-b border-border/40 last:border-0">
      <div className="mb-3">
        <Label className="text-sm font-medium leading-relaxed">
          <span className="text-primary mr-2 font-display">{question.questionNumber}.</span>
          {question.text}
          {question.required && <span className="text-destructive ml-1">*</span>}
        </Label>
        {question.helpText && (
          <p className="text-xs text-muted-foreground mt-1 ml-6">{question.helpText}</p>
        )}
      </div>

      <div className="ml-6 mb-3">{renderField()}</div>

      <div className="ml-6">
        <details className="group">
          <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
            Заметка аудитора
          </summary>
          <Textarea
            value={auditorNote || ""}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Заметка для себя (не попадёт в отчёт клиенту)..."
            rows={2}
            className="mt-2 text-xs"
          />
        </details>
      </div>
    </div>
  );
}
