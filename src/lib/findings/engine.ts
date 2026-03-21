import { GeneratedFinding, FindingContext } from "@/types/findings";
import { findingRules } from "./rules";

export function generateFindings(context: FindingContext): GeneratedFinding[] {
  const findings: GeneratedFinding[] = [];

  for (const rule of findingRules) {
    try {
      if (rule.condition(context)) {
        findings.push(rule.generate(context));
      }
    } catch {
      // Skip rules that error on missing data
    }
  }

  findings.sort((a, b) => {
    const priorityOrder = { p1: 0, p2: 1, p3: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return findings;
}
