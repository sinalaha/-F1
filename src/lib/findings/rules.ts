import { FindingRule } from "@/types/findings";

export const findingRules: FindingRule[] = [
  {
    id: "no_crm",
    condition: (ctx) => {
      const q16 = ctx.answers["q-16"];
      return q16?.value === "none" || q16?.value === "messenger";
    },
    generate: (ctx) => ({
      type: "risk",
      title: "Нет единой системы ведения клиентов",
      description: "Клиенты ведутся в мессенджерах или блокнотах. Высокий риск потери клиентов и истории взаимодействий.",
      priority: "p1",
      sourceQuestions: [16],
      recommendedActions: [
        "Внедрить CRM-систему",
        "Настроить автоматический захват заявок из всех каналов",
        "Создать единую карточку клиента",
      ],
      impactMoney: ctx.calculatorResults.lost_revenue || undefined,
    }),
  },
  {
    id: "slow_response",
    condition: (ctx) => {
      const rt = ctx.calculatorInputs.response_time_minutes;
      return rt !== undefined && rt > 60;
    },
    generate: (ctx) => ({
      type: "automation_point",
      title: "Медленный ответ на заявки — потеря горячих лидов",
      description: `Среднее время ответа: ${ctx.calculatorInputs.response_time_minutes} мин. При задержке более 60 минут конверсия падает на 30-50%.`,
      priority: "p1",
      sourceQuestions: [13],
      recommendedActions: [
        "Настроить автоматический ответ с подтверждением заявки",
        "Внедрить уведомления о новых заявках в реальном времени",
        "Настроить эскалацию при отсутствии ответа",
      ],
      impactMoney: ctx.calculatorResults.lost_revenue || undefined,
    }),
  },
  {
    id: "owner_bottleneck",
    condition: (ctx) => {
      const hours = ctx.calculatorInputs.owner_operational_hours_per_week;
      return hours !== undefined && hours > 30;
    },
    generate: (ctx) => {
      const hours = ctx.calculatorInputs.owner_operational_hours_per_week || 30;
      return {
        type: "inefficiency" as const,
        title: "Собственник перегружен операционными задачами",
        description: `Собственник тратит ${hours} ч/нед на операционку вместо стратегии и развития бизнеса.`,
        priority: "p1" as const,
        sourceQuestions: [10, 11],
        recommendedActions: [
          "Делегировать рутинные задачи через автоматизацию",
          "Создать регламенты для типовых процессов",
          "Настроить автоматические отчёты для контроля без ручного участия",
        ],
        impactMoney: ctx.calculatorResults.owner_time_cost || undefined,
      };
    },
  },
  {
    id: "high_manual_work",
    condition: (ctx) => {
      const hours = ctx.calculatorInputs.employee_manual_hours_per_week_per_person;
      return hours !== undefined && hours > 15;
    },
    generate: (ctx) => ({
      type: "inefficiency",
      title: "Высокая доля ручного труда в команде",
      description: `Сотрудники тратят ${ctx.calculatorInputs.employee_manual_hours_per_week_per_person} ч/нед на ручные задачи.`,
      priority: "p1",
      sourceQuestions: [7, 9],
      recommendedActions: [
        "Определить ТОП-5 самых времязатратных ручных операций",
        "Автоматизировать шаблонные действия (рассылки, заполнение документов)",
        "Внедрить чат-бот для типовых ответов клиентам",
      ],
      impactMoney: ctx.calculatorResults.manual_work_cost || undefined,
    }),
  },
  {
    id: "reporting_manual",
    condition: (ctx) => {
      const hours = ctx.calculatorInputs.reporting_hours_per_week;
      return hours !== undefined && hours > 5;
    },
    generate: (ctx) => ({
      type: "quick_win",
      title: "Ручная отчётность — быстрая возможность автоматизации",
      description: `На отчётность уходит ${ctx.calculatorInputs.reporting_hours_per_week} ч/нед. Автоматические дашборды сократят это на 80%.`,
      priority: "p2",
      sourceQuestions: [35],
      recommendedActions: [
        "Настроить автоматические дашборды для ключевых метрик",
        "Интегрировать источники данных в единую систему",
        "Автоматизировать формирование еженедельных/ежемесячных отчётов",
      ],
      impactMoney: ctx.calculatorResults.reporting_cost || undefined,
    }),
  },
  {
    id: "no_knowledge_base",
    condition: (ctx) => {
      const q22 = ctx.answers["q-22"];
      return q22?.value === "none" || q22?.value === "outdated";
    },
    generate: () => ({
      type: "risk",
      title: "Зависимость от ключевых сотрудников",
      description: "Нет актуальной базы знаний и регламентов. Уход ключевого сотрудника парализует работу.",
      priority: "p2",
      sourceQuestions: [22, 23],
      recommendedActions: [
        "Создать базу знаний с описанием ключевых процессов",
        "Внедрить систему чек-листов и шаблонов",
        "Настроить онбординг-процесс для новых сотрудников",
      ],
    }),
  },
  {
    id: "scaling_risk",
    condition: (ctx) => {
      const q38 = ctx.answers["q-38"];
      return q38?.value === "struggle" || q38?.value === "collapse";
    },
    generate: () => ({
      type: "risk",
      title: "Текущие процессы не выдержат 2x рост",
      description: "При увеличении объёма заявок в 2 раза текущие процессы сломаются. Необходима системная автоматизация до начала масштабирования.",
      priority: "p1",
      sourceQuestions: [38],
      recommendedActions: [
        "Провести аудит узких мест перед масштабированием",
        "Автоматизировать критические процессы",
        "Внедрить систему мониторинга нагрузки команды",
      ],
    }),
  },
  {
    id: "lead_loss",
    condition: (ctx) => {
      const q14 = ctx.answers["q-14"];
      return q14?.value === "often" || q14?.value === "very_often";
    },
    generate: (ctx) => ({
      type: "automation_point",
      title: "Системная потеря заявок — утечка выручки",
      description: "Заявки регулярно теряются или обрабатываются с опозданием.",
      priority: "p1",
      sourceQuestions: [14, 15],
      recommendedActions: [
        "Настроить автоматический захват всех заявок в единую систему",
        "Внедрить уведомления и эскалации для необработанных заявок",
        "Создать воронку продаж с автоматическим продвижением",
      ],
      impactMoney: ctx.calculatorResults.lost_revenue || undefined,
    }),
  },
  {
    id: "no_follow_up",
    condition: (ctx) => {
      const q17 = ctx.answers["q-17"];
      return q17?.value === "none" || q17?.value === "manual_random";
    },
    generate: () => ({
      type: "growth_opportunity",
      title: "Нет системы повторных касаний с клиентами",
      description: "Потенциальные клиенты, которые не купили сразу, не получают повторных касаний.",
      priority: "p2",
      sourceQuestions: [17],
      recommendedActions: [
        "Настроить автоматические цепочки follow-up",
        "Создать сегменты клиентов для целевых рассылок",
        "Внедрить триггерные уведомления на ключевые действия",
      ],
    }),
  },
  {
    id: "task_chaos",
    condition: (ctx) => {
      const q20 = ctx.answers["q-20"];
      return q20?.value === "often" || q20?.value === "very_often";
    },
    generate: () => ({
      type: "inefficiency",
      title: "Задачи регулярно теряются и срываются",
      description: "Нет надёжной системы контроля задач.",
      priority: "p2",
      sourceQuestions: [19, 20],
      recommendedActions: [
        "Внедрить специализированный инструмент для задач",
        "Настроить автоматические напоминания о дедлайнах",
        "Создать шаблоны типовых процессов с чек-листами",
      ],
    }),
  },
  {
    id: "high_error_rate",
    condition: (ctx) => {
      const q25 = ctx.answers["q-25"];
      return q25?.value === "weekly" || q25?.value === "daily";
    },
    generate: (ctx) => ({
      type: "risk",
      title: "Частые ошибки влияют на клиентов и финансы",
      description: "Ошибки происходят часто и напрямую влияют на клиентский опыт.",
      priority: "p1",
      sourceQuestions: [24, 25, 26],
      recommendedActions: [
        "Внедрить автоматические проверки на ключевых этапах",
        "Создать систему контроля качества с чек-листами",
        "Настроить уведомления об аномалиях и ошибках",
      ],
      impactMoney: ctx.calculatorResults.error_loss || undefined,
    }),
  },
  {
    id: "poor_analytics",
    condition: (ctx) => {
      const q34 = ctx.answers["q-34"];
      return q34?.value === "gut_feeling" || q34?.value === "none";
    },
    generate: () => ({
      type: "quick_win",
      title: "Решения принимаются \"по ощущениям\" — нет видимости бизнеса",
      description: "Отсутствие аналитики и дашбордов.",
      priority: "p2",
      sourceQuestions: [34, 36, 37],
      recommendedActions: [
        "Создать дашборд с ключевыми метриками бизнеса",
        "Настроить автоматический сбор данных из всех систем",
        "Внедрить еженедельный автоматический отчёт",
      ],
    }),
  },
  {
    id: "isolated_systems",
    condition: (ctx) => {
      const q32 = ctx.answers["q-32"];
      return q32?.value === "isolated";
    },
    generate: () => ({
      type: "automation_point",
      title: "Системы работают изолированно — двойная работа",
      description: "Отсутствие интеграций между инструментами.",
      priority: "p2",
      sourceQuestions: [32],
      recommendedActions: [
        "Составить карту интеграций между текущими системами",
        "Настроить автоматическую синхронизацию данных",
        "Рассмотреть замену изолированных инструментов на единую платформу",
      ],
    }),
  },
];
