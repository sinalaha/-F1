export interface LossBreakdown {
  daily: number;
  monthly: number;
  quarterly: number;
  yearly: number;
}

export function getLossBreakdown(yearlyLoss: number): LossBreakdown {
  const yearly = Number.isFinite(yearlyLoss) ? Math.max(0, yearlyLoss) : 0;
  return {
    daily: yearly / 365,
    monthly: yearly / 12,
    quarterly: yearly / 4,
    yearly,
  };
}
