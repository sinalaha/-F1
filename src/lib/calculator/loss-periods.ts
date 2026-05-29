export interface LossBreakdown {
  daily: number;
  monthly: number;
  quarterly: number;
  yearly: number;
}

export function getLossBreakdown(yearlyLoss: number): LossBreakdown {
  return {
    daily: yearlyLoss / 365,
    monthly: yearlyLoss / 12,
    quarterly: yearlyLoss / 4,
    yearly: yearlyLoss,
  };
}
