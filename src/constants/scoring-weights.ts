export const BLOCK_SCORE_WEIGHTS = {
  rule_based: 0.7,
  numeric_metric: 0.2,
  manual_adjustment: 0.1,
};

export const DIMENSION_WEIGHTS: Record<string, number> = {
  business_clarity: 0.08,
  team_efficiency: 0.14,
  lead_handling: 0.16,
  operations_maturity: 0.12,
  error_resilience: 0.12,
  tooling_maturity: 0.10,
  analytics_visibility: 0.10,
  scalability_readiness: 0.10,
  implementation_readiness: 0.08,
};

export const SCORE_BANDS = [
  { min: 0, max: 39, label: "Критический", color: "#FF4444", emoji: "🔴" },
  { min: 40, max: 59, label: "Низкая эффективность", color: "#FFB800", emoji: "🟡" },
  { min: 60, max: 79, label: "Средний уровень", color: "#FF8C00", emoji: "🟠" },
  { min: 80, max: 100, label: "Высокая зрелость", color: "#00D084", emoji: "🟢" },
] as const;

export const INDUSTRY_OPTIONS = [
  { value: "ecommerce", label: "Интернет-магазин / E-commerce" },
  { value: "services", label: "Услуги (B2C)" },
  { value: "b2b_services", label: "Услуги (B2B)" },
  { value: "saas", label: "IT / SaaS" },
  { value: "manufacturing", label: "Производство" },
  { value: "construction", label: "Строительство / Ремонт" },
  { value: "education", label: "Образование / Онлайн-школа" },
  { value: "medical", label: "Медицина / Клиника" },
  { value: "beauty", label: "Красота / Салон" },
  { value: "horeca", label: "HoReCa / Общепит" },
  { value: "logistics", label: "Логистика / Доставка" },
  { value: "real_estate", label: "Недвижимость" },
  { value: "consulting", label: "Консалтинг" },
  { value: "marketing", label: "Маркетинг / Реклама" },
  { value: "other", label: "Другое" },
] as const;
