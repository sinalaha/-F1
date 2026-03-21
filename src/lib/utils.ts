import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU").format(value);
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function getScoreColor(score: number): string {
  if (score < 40) return "text-chart-critical";
  if (score < 60) return "text-chart-low";
  if (score < 80) return "text-chart-medium";
  return "text-chart-high";
}

export function getScoreBgColor(score: number): string {
  if (score < 40) return "bg-chart-critical";
  if (score < 60) return "bg-chart-low";
  if (score < 80) return "bg-chart-medium";
  return "bg-chart-high";
}

export function getScoreLabel(score: number): string {
  if (score < 40) return "Критический";
  if (score < 60) return "Низкая эффективность";
  if (score < 80) return "Средний уровень";
  return "Высокая зрелость";
}
