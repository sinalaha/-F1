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
  if (score < 40) return "text-status-red";
  if (score < 60) return "text-status-yellow";
  if (score < 80) return "text-chart-medium";
  return "text-status-green";
}

export function getScoreBgColor(score: number): string {
  if (score < 40) return "bg-status-red";
  if (score < 60) return "bg-status-yellow";
  if (score < 80) return "bg-chart-medium";
  return "bg-status-green";
}

export function getScoreLabel(score: number): string {
  if (score < 40) return "Критический";
  if (score < 60) return "Низкая эффективность";
  if (score < 80) return "Средний уровень";
  return "Высокая зрелость";
}
