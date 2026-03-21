import Link from "next/link";
import { ArrowRight, BarChart3, FileText, Zap, Shield } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/40 backdrop-blur-sm sticky top-0 z-50 bg-background/80">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-lg font-bold">AuditPro</span>
          </div>
          <Link
            href="/login"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Войти
          </Link>
        </div>
      </header>

      <main>
        <section className="container py-24 md:py-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center rounded-full border border-border/60 bg-secondary/50 px-4 py-1.5 text-sm text-muted-foreground">
              Инструмент для AI-агентств
            </div>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              Аудит эффективности{" "}
              <span className="text-primary">бизнеса</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              Проведите диагностику бизнес-процессов клиента за 45 минут.
              Получите финансовую модель потерь, оценку зрелости и готовый
              PDF-отчёт для закрытия сделки.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/audits/new"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Начать аудит
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/audits"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-8 py-3 text-sm font-semibold hover:bg-secondary transition-colors"
              >
                История аудитов
              </Link>
            </div>
          </div>
        </section>

        <section className="container py-16 border-t border-border/40">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="rounded-xl border border-border/60 bg-card p-8">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">Живой калькулятор</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Финансовая модель обновляется в реальном времени по мере заполнения ответов. Клиент видит потери прямо на звонке.
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-card p-8">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">PDF-отчёт</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Профессиональный отчёт с оценками, рисками, рекомендациями и AI-резюме. Отправляйте клиенту сразу после звонка.
              </p>
            </div>
            <div className="rounded-xl border border-border/60 bg-card p-8">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-display text-lg font-semibold mb-2">9 направлений оценки</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                От работы с заявками до масштабируемости. 45 вопросов выявляют точки роста и узкие места.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/40 py-8">
        <div className="container text-center text-sm text-muted-foreground">
          AI Automation Agency — Аудит эффективности бизнеса
        </div>
      </footer>
    </div>
  );
}
