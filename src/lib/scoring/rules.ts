import { AuditAnswerData, RiskFlagKey } from "@/types/audit";
import { CalculatorInputs } from "@/types/calculator";

interface BlockScoringRules {
  calculateRuleScore: (answers: Record<string, AuditAnswerData>) => number;
  calculateNumericScore: (answers: Record<string, AuditAnswerData>, inputs: Partial<CalculatorInputs>) => number;
  detectRiskFlags: (answers: Record<string, AuditAnswerData>, inputs: Partial<CalculatorInputs>) => RiskFlagKey[];
}

function selectScore(answer: AuditAnswerData | undefined, scoreMap: Record<string, number>, defaultScore: number = 50): number {
  if (!answer?.value) return defaultScore;
  return scoreMap[answer.value] ?? defaultScore;
}

function averageScores(scores: number[]): number {
  if (scores.length === 0) return 50;
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

export const scoringRules: Record<string, BlockScoringRules> = {
  business_overview: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      if (answers["q-01"]?.value && answers["q-01"].value.length > 20) scores.push(80);
      else scores.push(40);
      if (answers["q-02"]?.numericValue) scores.push(80);
      if (answers["q-03"]?.numericValue) scores.push(80);
      if (answers["q-04"]?.numericValue) scores.push(80);
      if (answers["q-05"]?.numericValue) scores.push(80);
      return averageScores(scores);
    },
    calculateNumericScore: () => 60,
    detectRiskFlags: () => [],
  },

  team_routine: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      const q7 = answers["q-07"]?.numericValue;
      if (q7 !== undefined) {
        const weeklyHours = q7 * 5;
        if (weeklyHours <= 5) scores.push(90);
        else if (weeklyHours <= 10) scores.push(70);
        else if (weeklyHours <= 20) scores.push(50);
        else scores.push(25);
      }
      const q10 = answers["q-10"]?.numericValue;
      if (q10 !== undefined) {
        scores.push(Math.max(10, 100 - q10 * 10));
      }
      const q11 = answers["q-11"]?.numericValue;
      if (q11 !== undefined) {
        if (q11 <= 10) scores.push(90);
        else if (q11 <= 20) scores.push(65);
        else if (q11 <= 30) scores.push(40);
        else scores.push(20);
      }
      return averageScores(scores);
    },
    calculateNumericScore: (_, inputs) => {
      const hours = inputs.employee_manual_hours_per_week_per_person;
      if (!hours) return 50;
      if (hours <= 5) return 90;
      if (hours <= 10) return 70;
      if (hours <= 20) return 45;
      return 20;
    },
    detectRiskFlags: (answers) => {
      const flags: RiskFlagKey[] = [];
      const q7 = answers["q-07"]?.numericValue;
      if (q7 && q7 > 3) flags.push("high_manual_work");
      const q11 = answers["q-11"]?.numericValue;
      if (q11 && q11 > 30) flags.push("owner_bottleneck");
      return flags;
    },
  },

  lead_handling: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      scores.push(selectScore(answers["q-13"], {
        under_5min: 100, under_30min: 85, under_1hour: 65,
        under_4hours: 45, same_day: 30, next_day: 15, longer: 5,
      }));
      scores.push(selectScore(answers["q-14"], {
        never: 95, rarely: 75, sometimes: 50, often: 25, very_often: 10,
      }));
      scores.push(selectScore(answers["q-16"], {
        crm_full: 95, crm_partial: 70, spreadsheet: 45, messenger: 25, none: 10,
      }));
      scores.push(selectScore(answers["q-17"], {
        automated: 95, manual_system: 65, manual_random: 30, none: 10,
      }));
      scores.push(selectScore(answers["q-18"], {
        full: 90, partial: 60, informal: 35, none: 15,
      }));
      return averageScores(scores);
    },
    calculateNumericScore: (answers) => {
      const lost = answers["q-15"]?.numericValue;
      if (!lost) return 50;
      if (lost <= 2) return 85;
      if (lost <= 5) return 65;
      if (lost <= 15) return 40;
      return 20;
    },
    detectRiskFlags: (answers) => {
      const flags: RiskFlagKey[] = [];
      const q14 = answers["q-14"]?.value;
      if (q14 === "often" || q14 === "very_often") flags.push("lead_loss_risk");
      const q16 = answers["q-16"]?.value;
      if (q16 === "none" || q16 === "messenger") flags.push("crm_absent");
      return flags;
    },
  },

  operations: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      scores.push(selectScore(answers["q-19"], {
        project_tool: 90, spreadsheet: 55, messenger: 35, verbal: 15, mixed: 30,
      }));
      scores.push(selectScore(answers["q-20"], {
        never: 95, rarely: 75, sometimes: 50, often: 25, very_often: 10,
      }));
      scores.push(selectScore(answers["q-21"], {
        system: 90, email: 65, messenger: 45, verbal: 25, chaotic: 10,
      }));
      scores.push(selectScore(answers["q-22"], {
        full: 95, partial: 65, outdated: 40, none: 15,
      }));
      scores.push(selectScore(answers["q-23"], {
        no_impact: 95, minor: 75, moderate: 50, major: 25, critical: 5,
      }));
      return averageScores(scores);
    },
    calculateNumericScore: () => 50,
    detectRiskFlags: (answers) => {
      const flags: RiskFlagKey[] = [];
      const q20 = answers["q-20"]?.value;
      if (q20 === "often" || q20 === "very_often") flags.push("task_loss_risk");
      const q22 = answers["q-22"]?.value;
      if (q22 === "none") flags.push("key_person_dependency");
      const q23 = answers["q-23"]?.value;
      if (q23 === "major" || q23 === "critical") flags.push("key_person_dependency");
      return Array.from(new Set(flags));
    },
  },

  errors_losses: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      scores.push(selectScore(answers["q-25"], {
        never: 95, rarely: 70, weekly: 35, daily: 10,
      }));
      scores.push(selectScore(answers["q-27"], {
        automated: 95, manual_system: 70, informal: 40, none: 15,
      }));
      scores.push(selectScore(answers["q-28"], {
        never: 95, rarely: 80, sometimes: 55, often: 30, very_often: 10,
      }));
      return averageScores(scores);
    },
    calculateNumericScore: (answers) => {
      const cost = answers["q-26"]?.numericValue;
      if (!cost) return 50;
      if (cost <= 5000) return 85;
      if (cost <= 20000) return 60;
      if (cost <= 50000) return 40;
      return 20;
    },
    detectRiskFlags: (answers) => {
      const flags: RiskFlagKey[] = [];
      const q25 = answers["q-25"]?.value;
      if (q25 === "weekly" || q25 === "daily") flags.push("high_error_risk");
      return flags;
    },
  },

  tooling_automation: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      scores.push(selectScore(answers["q-32"], {
        integrated: 90, partial: 55, isolated: 20,
      }));
      const q30 = answers["q-30"]?.value;
      if (q30 && q30.length > 20) scores.push(70);
      else scores.push(30);
      const q31 = answers["q-31"]?.value;
      if (q31 && q31.length > 10) scores.push(35);
      else scores.push(70);
      return averageScores(scores);
    },
    calculateNumericScore: () => 50,
    detectRiskFlags: () => [],
  },

  analytics_visibility: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      scores.push(selectScore(answers["q-34"], {
        dashboard: 95, crm_reports: 70, spreadsheet: 45, gut_feeling: 20, none: 5,
      }));
      scores.push(selectScore(answers["q-36"], {
        data_driven: 90, mixed: 55, gut_feeling: 20,
      }));
      const q37 = answers["q-37"];
      if (q37?.value === "true" || q37?.value === "yes") scores.push(90);
      else scores.push(20);
      return averageScores(scores);
    },
    calculateNumericScore: (answers) => {
      const hours = answers["q-35"]?.numericValue;
      if (!hours) return 50;
      if (hours <= 2) return 85;
      if (hours <= 5) return 60;
      if (hours <= 10) return 35;
      return 15;
    },
    detectRiskFlags: (answers) => {
      const flags: RiskFlagKey[] = [];
      const q34 = answers["q-34"]?.value;
      if (q34 === "gut_feeling" || q34 === "none") flags.push("poor_visibility");
      const q35 = answers["q-35"]?.numericValue;
      if (q35 && q35 > 5) flags.push("reporting_manual");
      return flags;
    },
  },

  growth_scalability: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      scores.push(selectScore(answers["q-38"], {
        ready: 90, need_hire: 60, struggle: 30, collapse: 10,
      }));
      scores.push(selectScore(answers["q-41"], {
        detailed_plan: 85, general_idea: 50, no_plan: 20,
      }, 40));
      return averageScores(scores);
    },
    calculateNumericScore: () => 50,
    detectRiskFlags: (answers) => {
      const flags: RiskFlagKey[] = [];
      const q38 = answers["q-38"]?.value;
      if (q38 === "struggle" || q38 === "collapse") flags.push("scaling_break_risk");
      return flags;
    },
  },

  final_priorities: {
    calculateRuleScore: (answers) => {
      const scores: number[] = [];
      if (answers["q-42"]?.value && answers["q-42"].value.length > 10) scores.push(70);
      if (answers["q-43"]?.value && answers["q-43"].value.length > 10) scores.push(70);
      const q44 = answers["q-44"]?.value;
      if (q44 && q44 !== "not_sure") scores.push(75);
      else scores.push(40);
      return averageScores(scores);
    },
    calculateNumericScore: () => 60,
    detectRiskFlags: () => [],
  },
};
