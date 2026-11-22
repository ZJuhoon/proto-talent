// Readiness scoring (SKILL.md §7). Pure functions: identical input -> identical output.

export type Importance = "must" | "nice";
export type Confidence = "low" | "medium" | "high";

export interface SkillAssessmentInput {
  skillId: string;
  importance: Importance;
  requiredLevel: number; // 1–6
  evidenceLevel: number; // 0–6
  confidence: Confidence;
}

export interface ScoredSkill extends SkillAssessmentInput {
  weight: number;
  coverage: number;
  confidenceFactor: number;
  priority: number;
}

export const MAX_GAPS = 8;

const CONFIDENCE_FACTOR: Record<Confidence, number> = { high: 1.0, medium: 0.8, low: 0.6 };

export function weightOf(importance: Importance): number {
  return importance === "must" ? 2 : 1;
}

export function coverageOf(evidenceLevel: number, requiredLevel: number): number {
  const evidence = Math.max(0, evidenceLevel);
  // Guard: a required level of 0 (or less) means any evidence fully covers it.
  if (!(requiredLevel > 0)) return 1;
  return Math.min(evidence / requiredLevel, 1);
}

export function scoreSkill(s: SkillAssessmentInput): ScoredSkill {
  const weight = weightOf(s.importance);
  const coverage = coverageOf(s.evidenceLevel, s.requiredLevel);
  return {
    ...s,
    weight,
    coverage,
    confidenceFactor: CONFIDENCE_FACTOR[s.confidence],
    priority: weight * (1 - coverage),
  };
}

/** readiness = round(100 * Σ(w·c·k) / Σ(w)); 0 when there are no skills. */
export function computeReadiness(skills: SkillAssessmentInput[]): number {
  if (skills.length === 0) return 0;
  const scored = skills.map(scoreSkill);
  const totalWeight = scored.reduce((sum, s) => sum + s.weight, 0);
  const achieved = scored.reduce((sum, s) => sum + s.weight * s.coverage * s.confidenceFactor, 0);
  return Math.round((100 * achieved) / totalWeight);
}

/** Gaps sorted by priority desc (ties: must before nice, then skillId), top 8, fully-covered skills excluded. */
export function prioritiseGaps(skills: SkillAssessmentInput[], max = MAX_GAPS): ScoredSkill[] {
  return skills
    .map(scoreSkill)
    .filter((s) => s.priority > 0)
    .sort((a, b) => b.priority - a.priority || b.weight - a.weight || a.skillId.localeCompare(b.skillId))
    .slice(0, max);
}
