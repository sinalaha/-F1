import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { v4 as uuid } from "uuid";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const adminPassword = await hash("admin123", 12);
  await prisma.user.upsert({
    where: { email: "admin@audit.local" },
    update: {},
    create: {
      id: uuid(),
      email: "admin@audit.local",
      name: "Администратор",
      passwordHash: adminPassword,
      role: "admin",
    },
  });
  console.log("Admin user created.");

  const blocks = [
    {
      id: "block-01",
      slug: "business_overview",
      title: "Общее описание бизнеса",
      titleEn: "Business Overview",
      description: "Понимаем, чем занимается компания и как всё устроено",
      orderIndex: 0,
      scoreDimension: "business_clarity",
    },
    {
      id: "block-02",
      slug: "team_routine",
      title: "Рутина и нагрузка команды",
      titleEn: "Team Routine & Workload",
      description: "Ищем, где люди тратят время на повторяющиеся однообразные задачи",
      orderIndex: 1,
      scoreDimension: "team_efficiency",
    },
    {
      id: "block-03",
      slug: "lead_handling",
      title: "Заявки и работа с клиентами",
      titleEn: "Lead Handling & Client Work",
      description: "Смотрим, где теряются клиенты и как устроена воронка",
      orderIndex: 2,
      scoreDimension: "lead_handling",
    },
    {
      id: "block-04",
      slug: "operations",
      title: "Операционные процессы",
      titleEn: "Operations",
      description: "Ищем хаос внутри: где всё держится на людях, а не на системе",
      orderIndex: 3,
      scoreDimension: "operations_maturity",
    },
    {
      id: "block-05",
      slug: "errors_losses",
      title: "Ошибки и потери",
      titleEn: "Errors & Losses",
      description: "Ищем, где бизнес теряет деньги и репутацию из-за человеческого фактора",
      orderIndex: 4,
      scoreDimension: "error_resilience",
    },
    {
      id: "block-06",
      slug: "tooling_automation",
      title: "Инструменты и автоматизация",
      titleEn: "Tooling & Automation",
      description: "Смотрим, что уже есть и с чем можно работать",
      orderIndex: 5,
      scoreDimension: "tooling_maturity",
    },
    {
      id: "block-07",
      slug: "analytics_visibility",
      title: "Аналитика и видимость",
      titleEn: "Analytics & Visibility",
      description: "Проверяем, насколько руководитель видит, что происходит в компании",
      orderIndex: 6,
      scoreDimension: "analytics_visibility",
    },
    {
      id: "block-08",
      slug: "growth_scalability",
      title: "Рост и масштабирование",
      titleEn: "Growth & Scalability",
      description: "Понимаем, что мешает расти и где автоматизация поможет расти без хаоса",
      orderIndex: 7,
      scoreDimension: "scalability_readiness",
    },
    {
      id: "block-09",
      slug: "final_priorities",
      title: "Финальные приоритеты",
      titleEn: "Final Priorities",
      description: "Расставляем приоритеты и договариваемся о следующих шагах",
      orderIndex: 8,
      scoreDimension: "implementation_readiness",
    },
  ];

  for (const block of blocks) {
    await prisma.blockTemplate.upsert({
      where: { slug: block.slug },
      update: block,
      create: block,
    });
  }
  console.log("9 blocks seeded.");

  const questions = [
    // Block 1 — Business Overview
    { id: "q-01", blockId: "block-01", orderIndex: 0, questionNumber: 1, text: "Опишите ваш бизнес в двух-трёх предложениях: чем занимаетесь, кто ваши клиенты, как устроена работа в целом?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["business_clarity"], aiTags: ["business_description", "industry", "clients"], helpText: "Попросите описать сферу, продукт/услугу, целевую аудиторию" },
    { id: "q-02", blockId: "block-01", orderIndex: 1, questionNumber: 2, text: "Сколько человек работает в компании (включая вас)?", answerType: "number", required: true, calculatorTags: ["team_size"], scoreTags: ["business_clarity"], aiTags: ["team_size"], helpText: "Включая собственника, удалённых сотрудников, фрилансеров на постоянной основе" },
    { id: "q-03", blockId: "block-01", orderIndex: 2, questionNumber: 3, text: "Какой примерный ежемесячный оборот бизнеса?", answerType: "currency", required: true, calculatorTags: ["revenue"], scoreTags: ["business_clarity"], aiTags: ["revenue", "business_scale"], helpText: "Примерный порядок цифр, не обязательно точная сумма" },
    { id: "q-04", blockId: "block-01", orderIndex: 3, questionNumber: 4, text: "Сколько заявок / обращений / новых клиентов приходит в месяц?", answerType: "number", required: true, calculatorTags: ["leads_per_period"], scoreTags: ["business_clarity", "lead_handling"], aiTags: ["lead_volume", "demand"], helpText: "Все каналы суммарно" },
    { id: "q-05", blockId: "block-01", orderIndex: 4, questionNumber: 5, text: "Какой средний чек сделки или услуги?", answerType: "currency", required: true, calculatorTags: ["avg_check"], scoreTags: ["business_clarity"], aiTags: ["avg_check", "pricing"], helpText: "Средняя стоимость одной сделки/заказа" },

    // Block 2 — Team Routine
    { id: "q-06", blockId: "block-02", orderIndex: 0, questionNumber: 6, text: "Опишите типичный рабочий день вашего ключевого сотрудника — что он делает руками каждый день?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["team_efficiency"], aiTags: ["daily_routine", "manual_work"], helpText: "Попросите перечислить 3-5 основных задач" },
    { id: "q-07", blockId: "block-02", orderIndex: 1, questionNumber: 7, text: "Сколько часов в день у сотрудников уходит на повторяющиеся, рутинные задачи?", answerType: "number", required: true, calculatorTags: ["employee_manual_hours_per_week_per_person"], scoreTags: ["team_efficiency"], aiTags: ["routine_hours", "manual_work_volume"], helpText: "Среднее по команде, в часах в день. Будет пересчитано в часы/неделю (×5)" },
    { id: "q-08", blockId: "block-02", orderIndex: 2, questionNumber: 8, text: "Сколько времени в день уходит на переписку, ответы клиентам, согласования?", answerType: "number", required: true, calculatorTags: ["communication_hours"], scoreTags: ["team_efficiency"], aiTags: ["communication_overhead"], helpText: "В часах. Включите мессенджеры, почту, звонки" },
    { id: "q-09", blockId: "block-02", orderIndex: 3, questionNumber: 9, text: "Есть ли у вас задачи, которые делаются \"вручную\", хотя могли бы делаться автоматически? Если да — какие?", answerType: "textarea", required: false, calculatorTags: ["repeated_tasks_per_day"], scoreTags: ["team_efficiency", "tooling_maturity"], aiTags: ["automation_candidates", "manual_tasks"], helpText: "Копирование данных, шаблонные сообщения, заполнение таблиц" },
    { id: "q-10", blockId: "block-02", orderIndex: 4, questionNumber: 10, text: "Насколько загружен лично ты / собственник операционными задачами? (шкала 1–10)", answerType: "scale_1_10", required: true, calculatorTags: ["owner_operational_hours_per_week"], scoreTags: ["team_efficiency", "operations_maturity"], aiTags: ["owner_load", "delegation"], helpText: "1 — практически не участвует, 10 — полностью погружён в операционку" },
    { id: "q-11", blockId: "block-02", orderIndex: 5, questionNumber: 11, text: "Сколько часов в неделю собственник тратит на операционные задачи (не стратегические)?", answerType: "number", required: true, calculatorTags: ["owner_operational_hours_per_week"], scoreTags: ["team_efficiency"], aiTags: ["owner_hours", "owner_bottleneck"], helpText: "Считайте только рутинные, повторяющиеся, не стратегические задачи" },

    // Block 3 — Lead Handling
    { id: "q-12", blockId: "block-03", orderIndex: 0, questionNumber: 12, text: "Как к вам приходят заявки? (каналы)", answerType: "multi_select", required: true, options: [{ value: "website", label: "Сайт / лендинг" }, { value: "phone", label: "Телефон" }, { value: "whatsapp", label: "WhatsApp" }, { value: "telegram", label: "Telegram" }, { value: "email", label: "Email" }, { value: "social", label: "Соцсети" }, { value: "referral", label: "Сарафанное радио" }, { value: "ads", label: "Реклама" }, { value: "other", label: "Другое" }], calculatorTags: [], scoreTags: ["lead_handling"], aiTags: ["lead_channels", "marketing"], helpText: "Выберите все каналы" },
    { id: "q-13", blockId: "block-03", orderIndex: 1, questionNumber: 13, text: "Как быстро вы отвечаете на новую заявку?", answerType: "single_select", required: true, options: [{ value: "under_5min", label: "До 5 минут" }, { value: "under_30min", label: "До 30 минут" }, { value: "under_1hour", label: "До 1 часа" }, { value: "under_4hours", label: "До 4 часов" }, { value: "same_day", label: "В течение дня" }, { value: "next_day", label: "На следующий день" }, { value: "longer", label: "Более суток" }], calculatorTags: ["response_time_minutes"], scoreTags: ["lead_handling"], aiTags: ["response_speed", "lead_loss_risk"], helpText: "Типичное время от получения заявки до первого ответа" },
    { id: "q-14", blockId: "block-03", orderIndex: 2, questionNumber: 14, text: "Бывает ли, что заявки теряются, забываются или обрабатываются с опозданием?", answerType: "single_select", required: true, options: [{ value: "never", label: "Никогда" }, { value: "rarely", label: "Редко (1-2 раза в месяц)" }, { value: "sometimes", label: "Иногда (еженедельно)" }, { value: "often", label: "Часто (несколько раз в неделю)" }, { value: "very_often", label: "Очень часто (ежедневно)" }], calculatorTags: ["lost_leads_per_period"], scoreTags: ["lead_handling"], aiTags: ["lead_loss", "process_reliability"], helpText: null },
    { id: "q-15", blockId: "block-03", orderIndex: 3, questionNumber: 15, text: "Сколько заявок в месяц, по вашей оценке, вы теряете или не дорабатываете?", answerType: "number", required: false, calculatorTags: ["lost_leads_per_period"], scoreTags: ["lead_handling"], aiTags: ["lost_leads_count", "revenue_leak"], helpText: "Примерная оценка, можно порядок цифр" },
    { id: "q-16", blockId: "block-03", orderIndex: 4, questionNumber: 16, text: "Есть ли у вас CRM или система ведения клиентов?", answerType: "single_select", required: true, options: [{ value: "crm_full", label: "Да, полноценная CRM" }, { value: "crm_partial", label: "Да, но используем частично" }, { value: "spreadsheet", label: "Ведём в таблицах" }, { value: "messenger", label: "В мессенджерах / блокноте" }, { value: "none", label: "Нет системы" }], calculatorTags: [], scoreTags: ["lead_handling", "tooling_maturity"], aiTags: ["crm_status", "client_management"], helpText: null },
    { id: "q-17", blockId: "block-03", orderIndex: 5, questionNumber: 17, text: "Как устроен повторный контакт с клиентами (follow-up, допродажи, реактивация)?", answerType: "single_select", required: true, options: [{ value: "automated", label: "Автоматизировано (CRM, рассылки)" }, { value: "manual_system", label: "Вручную, но есть система/регламент" }, { value: "manual_random", label: "Вручную, по памяти" }, { value: "none", label: "Не делаем" }], calculatorTags: [], scoreTags: ["lead_handling"], aiTags: ["follow_up", "client_retention"], helpText: null },
    { id: "q-18", blockId: "block-03", orderIndex: 6, questionNumber: 18, text: "Есть ли скрипты, шаблоны, регламенты для работы с клиентами?", answerType: "single_select", required: true, options: [{ value: "full", label: "Да, полный набор" }, { value: "partial", label: "Частично" }, { value: "informal", label: "Устные договорённости" }, { value: "none", label: "Нет" }], calculatorTags: [], scoreTags: ["lead_handling", "operations_maturity"], aiTags: ["scripts", "standardization"], helpText: null },

    // Block 4 — Operations
    { id: "q-19", blockId: "block-04", orderIndex: 0, questionNumber: 19, text: "Как у вас устроена постановка и контроль задач?", answerType: "single_select", required: true, options: [{ value: "project_tool", label: "Специализированный инструмент (Trello, Asana, Bitrix и т.д.)" }, { value: "spreadsheet", label: "Таблицы" }, { value: "messenger", label: "В мессенджерах" }, { value: "verbal", label: "Устно" }, { value: "mixed", label: "Всё вместе, нет единой системы" }], calculatorTags: [], scoreTags: ["operations_maturity"], aiTags: ["task_management", "process_maturity"], helpText: null },
    { id: "q-20", blockId: "block-04", orderIndex: 1, questionNumber: 20, text: "Бывает ли, что задачи теряются, забываются, не выполняются в срок?", answerType: "single_select", required: true, options: [{ value: "never", label: "Никогда" }, { value: "rarely", label: "Редко" }, { value: "sometimes", label: "Иногда" }, { value: "often", label: "Часто" }, { value: "very_often", label: "Постоянно" }], calculatorTags: [], scoreTags: ["operations_maturity"], aiTags: ["task_loss", "reliability"], helpText: null },
    { id: "q-21", blockId: "block-04", orderIndex: 2, questionNumber: 21, text: "Как передается информация между сотрудниками?", answerType: "single_select", required: true, options: [{ value: "system", label: "Через единую систему" }, { value: "email", label: "По почте" }, { value: "messenger", label: "В мессенджерах" }, { value: "verbal", label: "Устно / на совещаниях" }, { value: "chaotic", label: "Хаотично, нет единого канала" }], calculatorTags: [], scoreTags: ["operations_maturity"], aiTags: ["communication", "info_transfer"], helpText: null },
    { id: "q-22", blockId: "block-04", orderIndex: 3, questionNumber: 22, text: "Есть ли у вас регламенты, инструкции, базы знаний?", answerType: "single_select", required: true, options: [{ value: "full", label: "Да, задокументировано и актуально" }, { value: "partial", label: "Частично, не всё описано" }, { value: "outdated", label: "Есть, но устарели" }, { value: "none", label: "Нет" }], calculatorTags: [], scoreTags: ["operations_maturity"], aiTags: ["knowledge_base", "documentation"], helpText: null },
    { id: "q-23", blockId: "block-04", orderIndex: 4, questionNumber: 23, text: "Насколько бизнес зависит от конкретных людей — если ключевой сотрудник заболеет, что произойдет?", answerType: "single_select", required: true, options: [{ value: "no_impact", label: "Работа продолжится без перебоев" }, { value: "minor", label: "Незначительные задержки" }, { value: "moderate", label: "Заметные проблемы, но справимся" }, { value: "major", label: "Серьёзные нарушения работы" }, { value: "critical", label: "Всё остановится" }], calculatorTags: [], scoreTags: ["operations_maturity", "error_resilience"], aiTags: ["key_person_dependency", "bus_factor"], helpText: "Важный индикатор системности процессов" },

    // Block 5 — Errors & Losses
    { id: "q-24", blockId: "block-05", orderIndex: 0, questionNumber: 24, text: "Какие ошибки случаются чаще всего в вашей работе? (человеческий фактор, забытые задачи, неверные данные и т.д.)", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["error_resilience"], aiTags: ["common_errors", "error_patterns"], helpText: "Попросите привести конкретные примеры" },
    { id: "q-25", blockId: "block-05", orderIndex: 1, questionNumber: 25, text: "Как часто происходят ошибки, влияющие на клиента или деньги?", answerType: "single_select", required: true, options: [{ value: "never", label: "Практически никогда" }, { value: "rarely", label: "Раз в месяц" }, { value: "weekly", label: "Еженедельно" }, { value: "daily", label: "Ежедневно" }], calculatorTags: ["error_count_per_period"], scoreTags: ["error_resilience"], aiTags: ["error_frequency", "financial_impact"], helpText: null },
    { id: "q-26", blockId: "block-05", orderIndex: 2, questionNumber: 26, text: "Во сколько обходится одна типичная ошибка (потеря сделки, возврат, переработка)?", answerType: "currency", required: false, calculatorTags: ["average_error_cost"], scoreTags: ["error_resilience"], aiTags: ["error_cost", "loss_per_error"], helpText: "Порядок суммы: 1 000, 10 000, 100 000 ₽" },
    { id: "q-27", blockId: "block-05", orderIndex: 3, questionNumber: 27, text: "Есть ли у вас система контроля качества или проверки работ перед сдачей клиенту?", answerType: "single_select", required: true, options: [{ value: "automated", label: "Да, с автоматическими проверками" }, { value: "manual_system", label: "Да, ручная проверка по чек-листу" }, { value: "informal", label: "Проверяем, но без системы" }, { value: "none", label: "Нет" }], calculatorTags: [], scoreTags: ["error_resilience", "operations_maturity"], aiTags: ["quality_control", "qa_process"], helpText: null },
    { id: "q-28", blockId: "block-05", orderIndex: 4, questionNumber: 28, text: "Как часто срываются дедлайны?", answerType: "single_select", required: true, options: [{ value: "never", label: "Практически никогда" }, { value: "rarely", label: "Редко (до 10%)" }, { value: "sometimes", label: "Иногда (10-30%)" }, { value: "often", label: "Часто (30-50%)" }, { value: "very_often", label: "Постоянно (более 50%)" }], calculatorTags: [], scoreTags: ["error_resilience", "operations_maturity"], aiTags: ["deadline_reliability", "project_management"], helpText: null },

    // Block 6 — Tooling & Automation
    { id: "q-29", blockId: "block-06", orderIndex: 0, questionNumber: 29, text: "Какие инструменты и сервисы вы сейчас используете в работе?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["tooling_maturity"], aiTags: ["current_tools", "tech_stack"], helpText: "CRM, мессенджеры, таблицы, телефония, сайт, бухгалтерия" },
    { id: "q-30", blockId: "block-06", orderIndex: 1, questionNumber: 30, text: "Какие процессы уже автоматизированы (хотя бы частично)?", answerType: "textarea", required: false, calculatorTags: [], scoreTags: ["tooling_maturity"], aiTags: ["existing_automation", "automation_level"], helpText: null },
    { id: "q-31", blockId: "block-06", orderIndex: 2, questionNumber: 31, text: "Что делается в Excel / Google Sheets вместо специализированного инструмента?", answerType: "textarea", required: false, calculatorTags: [], scoreTags: ["tooling_maturity"], aiTags: ["spreadsheet_usage", "tool_gap"], helpText: "Типичный сигнал нехватки автоматизации" },
    { id: "q-32", blockId: "block-06", orderIndex: 3, questionNumber: 32, text: "Есть ли у вас интеграции между системами или всё работает изолированно?", answerType: "single_select", required: true, options: [{ value: "integrated", label: "Системы интегрированы" }, { value: "partial", label: "Частичная интеграция" }, { value: "isolated", label: "Всё работает изолированно" }], calculatorTags: [], scoreTags: ["tooling_maturity"], aiTags: ["integration_level", "data_silos"], helpText: null },
    { id: "q-33", blockId: "block-06", orderIndex: 4, questionNumber: 33, text: "Были ли попытки автоматизации — что получилось, а что нет?", answerType: "textarea", required: false, calculatorTags: [], scoreTags: ["tooling_maturity", "implementation_readiness"], aiTags: ["automation_history", "past_experience"], helpText: "Важно понять предыдущий опыт и возможные барьеры" },

    // Block 7 — Analytics & Visibility
    { id: "q-34", blockId: "block-07", orderIndex: 0, questionNumber: 34, text: "Как вы отслеживаете ключевые показатели бизнеса?", answerType: "single_select", required: true, options: [{ value: "dashboard", label: "Есть дашборд / BI-система" }, { value: "crm_reports", label: "Отчёты в CRM" }, { value: "spreadsheet", label: "Таблицы / вручную" }, { value: "gut_feeling", label: "По ощущениям" }, { value: "none", label: "Не отслеживаем" }], calculatorTags: [], scoreTags: ["analytics_visibility"], aiTags: ["kpi_tracking", "data_driven"], helpText: null },
    { id: "q-35", blockId: "block-07", orderIndex: 1, questionNumber: 35, text: "Сколько времени уходит на формирование отчётов и сводок?", answerType: "number", required: true, calculatorTags: ["reporting_hours_per_week"], scoreTags: ["analytics_visibility"], aiTags: ["reporting_effort", "reporting_automation"], helpText: "Часов в неделю суммарно по компании" },
    { id: "q-36", blockId: "block-07", orderIndex: 2, questionNumber: 36, text: "Принимаете ли вы решения на основе данных или больше \"по ощущениям\"?", answerType: "single_select", required: true, options: [{ value: "data_driven", label: "Решения на данных" }, { value: "mixed", label: "Комбинация данных и интуиции" }, { value: "gut_feeling", label: "Больше по ощущениям" }], calculatorTags: [], scoreTags: ["analytics_visibility"], aiTags: ["decision_making", "data_maturity"], helpText: null },
    { id: "q-37", blockId: "block-07", orderIndex: 3, questionNumber: 37, text: "Есть ли у вас дашборд или единая точка, где видно состояние бизнеса?", answerType: "boolean", required: true, calculatorTags: [], scoreTags: ["analytics_visibility"], aiTags: ["dashboard", "visibility"], helpText: null },

    // Block 8 — Growth & Scalability
    { id: "q-38", blockId: "block-08", orderIndex: 0, questionNumber: 38, text: "Что произойдёт с вашими процессами, если количество заявок удвоится?", answerType: "single_select", required: true, options: [{ value: "ready", label: "Справимся без проблем" }, { value: "need_hire", label: "Нужно нанять людей" }, { value: "struggle", label: "Будут серьёзные сложности" }, { value: "collapse", label: "Всё развалится" }], calculatorTags: [], scoreTags: ["scalability_readiness"], aiTags: ["scaling_capacity", "growth_readiness"], helpText: "Ключевой индикатор масштабируемости" },
    { id: "q-39", blockId: "block-08", orderIndex: 1, questionNumber: 39, text: "Что сейчас мешает расти быстрее?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["scalability_readiness"], aiTags: ["growth_blockers", "bottlenecks"], helpText: "Не хватает клиентов, рук, системы, денег?" },
    { id: "q-40", blockId: "block-08", orderIndex: 2, questionNumber: 40, text: "Где \"узкое место\" — процесс, человек, инструмент?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["scalability_readiness"], aiTags: ["bottleneck_location", "constraint"], helpText: null },
    { id: "q-41", blockId: "block-08", orderIndex: 3, questionNumber: 41, text: "Есть ли у вас план роста или автоматизации?", answerType: "single_select", required: false, options: [{ value: "detailed_plan", label: "Да, детальный план" }, { value: "general_idea", label: "Общее понимание" }, { value: "no_plan", label: "Нет плана" }], calculatorTags: [], scoreTags: ["scalability_readiness", "implementation_readiness"], aiTags: ["growth_plan", "strategic_vision"], helpText: null },

    // Block 9 — Final Priorities
    { id: "q-42", blockId: "block-09", orderIndex: 0, questionNumber: 42, text: "Если бы вы могли решить одну проблему прямо сейчас — что бы это было?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["implementation_readiness"], aiTags: ["top_priority", "pain_point"], helpText: "Самая болезненная точка прямо сейчас" },
    { id: "q-43", blockId: "block-09", orderIndex: 1, questionNumber: 43, text: "Какой результат от автоматизации для вас был бы самым ценным?", answerType: "textarea", required: true, calculatorTags: [], scoreTags: ["implementation_readiness"], aiTags: ["desired_outcome", "expectations"], helpText: null },
    { id: "q-44", blockId: "block-09", orderIndex: 2, questionNumber: 44, text: "Какой бюджет вы рассматриваете на автоматизацию / внедрение (ориентировочно)?", answerType: "single_select", required: false, options: [{ value: "under_50k", label: "До 50 000 ₽" }, { value: "50k_150k", label: "50 000 — 150 000 ₽" }, { value: "150k_500k", label: "150 000 — 500 000 ₽" }, { value: "500k_1m", label: "500 000 — 1 000 000 ₽" }, { value: "over_1m", label: "Более 1 000 000 ₽" }, { value: "not_sure", label: "Пока не определились" }], calculatorTags: ["estimated_automation_cost"], scoreTags: ["implementation_readiness"], aiTags: ["budget", "investment_readiness"], helpText: null },
    { id: "q-45", blockId: "block-09", orderIndex: 3, questionNumber: 45, text: "Есть ли что-то важное о вашем бизнесе, что мы не обсудили?", answerType: "textarea", required: false, calculatorTags: [], scoreTags: [], aiTags: ["additional_context"], helpText: "Свободное поле для любых комментариев клиента" },
  ];

  for (const q of questions) {
    await prisma.questionTemplate.upsert({
      where: { id: q.id },
      update: q,
      create: q,
    });
  }
  console.log("45 questions seeded.");
  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
