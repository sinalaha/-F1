import Link from "next/link";
import { ArrowRight, BarChart3, FileText, Shield, Zap, CheckCircle2, ArrowUpRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background gradient-mesh">
      {/* Header — glass panel like ai-delivery.shop */}
      <header className="border-b border-[hsl(var(--color-border)/0.4)] glass-panel sticky top-0 z-50">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-primary font-bold text-lg tracking-tight">AI</span>
            <span className="font-semibold text-lg text-foreground tracking-tight">Delivery</span>
            <span className="text-[hsl(var(--color-border))] text-sm mx-1.5">/</span>
            <span className="text-muted-foreground text-sm">Аудит</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors"
            >
              Войти
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="container py-24 md:py-36">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-8 inline-flex items-center rounded-full border border-[hsl(var(--color-accent)/0.15)] bg-[hsl(var(--color-accent)/0.06)] px-4 py-1.5 text-sm text-primary gap-2">
              <Zap className="h-3.5 w-3.5" />
              Инструмент AI Delivery
            </div>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl leading-[1.1]">
              Аудит эффективности{" "}
              <span className="text-primary">бизнеса</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
              Выявляем потери, считаем стоимость бездействия и показываем
              точки автоматизации — за 45 минут. Готовый PDF-отчёт для закрытия сделки.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/audits/new"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3.5 text-sm font-semibold text-primary-foreground hover:bg-primary/85 transition-all btn-press shadow-glow"
              >
                Начать аудит
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/audits"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[hsl(var(--color-border)/0.5)] bg-transparent px-8 py-3.5 text-sm font-semibold hover:bg-[hsl(var(--color-bg-elevated))] hover:border-[hsl(var(--color-accent)/0.15)] transition-all btn-press"
              >
                История аудитов
              </Link>
            </div>
          </div>
        </section>

        {/* Metrics strip — like the live demo section on ai-delivery.shop */}
        <section className="border-y border-[hsl(var(--color-border)/0.3)]">
          <div className="container py-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
              {[
                { value: "45", unit: "мин", label: "Полный аудит" },
                { value: "9", unit: "", label: "Направлений оценки" },
                { value: "45", unit: "", label: "Вопросов анализа" },
                { value: "PDF", unit: "", label: "Готовый отчёт" },
              ].map((item) => (
                <div key={item.label} className="text-center">
                  <div className="flex items-baseline justify-center gap-1">
                    <span className="text-3xl md:text-4xl font-bold font-mono text-foreground">{item.value}</span>
                    {item.unit && <span className="text-muted-foreground text-sm">{item.unit}</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features — like the service cards on ai-delivery.shop */}
        <section className="container py-20">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Что вы получите</h2>
            <p className="text-muted-foreground mt-3">Готовые артефакты, а не рекомендации.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                icon: BarChart3,
                title: "Живой калькулятор",
                desc: "Финансовая модель обновляется в реальном времени. Клиент видит потери прямо на звонке.",
                tag: "Live",
              },
              {
                icon: FileText,
                title: "PDF-отчёт",
                desc: "Профессиональный отчёт с оценками, рисками, рекомендациями и AI-резюме.",
                tag: "Export",
              },
              {
                icon: Shield,
                title: "9 направлений оценки",
                desc: "От работы с заявками до масштабируемости. 45 вопросов выявляют точки роста.",
                tag: "Аудит",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="group rounded-xl border border-[hsl(var(--color-border)/0.4)] bg-[hsl(var(--color-bg-panel))] p-7 card-hover"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="h-11 w-11 rounded-lg bg-[hsl(var(--color-accent)/0.08)] border border-[hsl(var(--color-accent)/0.12)] flex items-center justify-center">
                    <item.icon className="h-5 w-5 text-primary" />
                  </div>
                  <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{item.tag}</span>
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works — like ai-delivery.shop "Как работаем" section */}
        <section className="border-t border-[hsl(var(--color-border)/0.3)]">
          <div className="container py-20">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Как это работает</h2>
              <p className="text-muted-foreground mt-3">От заявки до результата — 3 шага</p>
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              {[
                { step: "1", title: "Заполните анкету", desc: "45 вопросов по 9 направлениям бизнеса. Калькулятор считает потери в реальном времени.", icon: CheckCircle2 },
                { step: "2", title: "Получите анализ", desc: "AI-движок генерирует выводы, приоритеты и рекомендации по автоматизации.", icon: Zap },
                { step: "3", title: "Закройте сделку", desc: "Скачайте PDF, покажите презентацию, отправьте клиенту ссылку на внедрение.", icon: ArrowUpRight },
              ].map((item) => (
                <div key={item.step} className="relative rounded-xl border border-[hsl(var(--color-border)/0.4)] bg-[hsl(var(--color-bg-panel))] p-7 card-hover">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-3xl font-bold font-mono text-[hsl(var(--color-accent)/0.2)]">{item.step}</span>
                    <div className="h-9 w-9 rounded-lg bg-[hsl(var(--color-accent)/0.08)] border border-[hsl(var(--color-accent)/0.12)] flex items-center justify-center">
                      <item.icon className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-[hsl(var(--color-border)/0.3)]">
          <div className="container py-20 text-center">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4">Начнём с одного аудита</h2>
            <p className="text-muted-foreground max-w-xl mx-auto mb-8">
              Покажите клиенту реальные потери и потенциал автоматизации за 45 минут.
            </p>
            <Link
              href="/audits/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-10 py-4 text-base font-semibold text-primary-foreground hover:bg-primary/85 transition-all btn-press shadow-glow"
            >
              <Zap className="h-4 w-4" />
              Создать аудит
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[hsl(var(--color-border)/0.3)] py-8">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="text-primary font-bold">AI</span>
            <span className="font-semibold text-foreground">Delivery</span>
            <span className="mx-2">·</span>
            <span>Автоматизация бизнеса под ключ</span>
          </div>
          <a href="https://ai-delivery.shop" target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors">
            ai-delivery.shop
          </a>
        </div>
      </footer>
    </div>
  );
}
