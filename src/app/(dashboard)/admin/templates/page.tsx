"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Block {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  description: string;
  orderIndex: number;
  scoreDimension: string;
  questions: Question[];
}

interface Question {
  id: string;
  questionNumber: number;
  text: string;
  answerType: string;
  required: boolean;
  calculatorTags: string[];
  scoreTags: string[];
  aiTags: string[];
  isActive: boolean;
}

export default function TemplatesPage() {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audits")
      .then(() => {
        return fetch("/api/audits").then((r) => r.json());
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    fetch("/api/templates")
      .then((r) => {
        if (r.ok) return r.json();
        return [];
      })
      .then(setBlocks)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Шаблоны вопросов</h1>
        <p className="text-muted-foreground mt-1">
          9 блоков, 45 вопросов. Вопросы зафиксированы и загружаются из seed-файла.
        </p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-6 bg-secondary rounded w-1/3 mb-4" />
                <div className="h-4 bg-secondary rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : blocks.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <p className="text-muted-foreground mb-2">Шаблоны ещё не загружены</p>
            <p className="text-sm text-muted-foreground">
              Выполните <code className="bg-secondary px-2 py-0.5 rounded text-xs">npx prisma db seed</code> для загрузки вопросов
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {blocks.map((block) => (
            <Card key={block.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{block.title}</CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline">{block.scoreDimension}</Badge>
                    <Badge variant="secondary">{block.questions?.length || 0} вопросов</Badge>
                  </div>
                </div>
                {block.description && (
                  <p className="text-sm text-muted-foreground">{block.description}</p>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(block.questions || []).map((q) => (
                    <div key={q.id} className="flex items-start gap-3 py-2 border-b border-[hsl(var(--color-border)/0.3)] last:border-0">
                      <span className="text-primary font-mono font-semibold text-sm w-8 flex-shrink-0">
                        {q.questionNumber}.
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm leading-relaxed">{q.text}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          <Badge variant="outline" className="text-[10px]">{q.answerType}</Badge>
                          {q.required && <Badge variant="critical" className="text-[10px]">обязательный</Badge>}
                          {q.calculatorTags.map((t) => (
                            <Badge key={t} variant="secondary" className="text-[10px]">calc:{t}</Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
