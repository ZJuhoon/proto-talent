import { describe, expect, it } from "vitest";
import { computeReadiness, coverageOf, prioritiseGaps, type SkillAssessmentInput } from "@/lib/scoring/readiness";

const s = (o: Partial<SkillAssessmentInput>): SkillAssessmentInput => ({
  skillId: "x", importance: "must", requiredLevel: 3, evidenceLevel: 3, confidence: "high", ...o,
});

describe("computeReadiness", () => {
  it("returns 0 for no skills", () => expect(computeReadiness([])).toBe(0));

  it("returns 100 when every skill is met with high confidence", () => {
    expect(computeReadiness([s({ skillId: "a" }), s({ skillId: "b", importance: "nice", evidenceLevel: 6 })])).toBe(100);
  });

  it("returns 0 when every skill is missing", () => {
    expect(computeReadiness([s({ evidenceLevel: 0 }), s({ skillId: "b", evidenceLevel: 0, importance: "nice" })])).toBe(0);
  });

  it("applies weights, coverage and confidence factors", () => {
    // must: c=2/4=0.5, k=0.8 -> 2*0.5*0.8 = 0.8 ; nice: c=1, k=0.6 -> 0.6 ; Σw = 3
    const score = computeReadiness([
      s({ skillId: "a", requiredLevel: 4, evidenceLevel: 2, confidence: "medium" }),
      s({ skillId: "b", importance: "nice", requiredLevel: 2, evidenceLevel: 5, confidence: "low" }),
    ]);
    expect(score).toBe(Math.round((100 * 1.4) / 3));
  });

  it("guards against required_level of 0", () => {
    expect(coverageOf(0, 0)).toBe(1);
    expect(Number.isFinite(computeReadiness([s({ requiredLevel: 0, evidenceLevel: 0 })]))).toBe(true);
  });

  it("caps coverage at 1 and clamps negative evidence", () => {
    expect(coverageOf(6, 2)).toBe(1);
    expect(coverageOf(-1, 2)).toBe(0);
  });

  it("is deterministic", () => {
    const input = [s({ skillId: "a", evidenceLevel: 1 }), s({ skillId: "b", evidenceLevel: 2, confidence: "low" })];
    expect(new Set([1, 2, 3].map(() => computeReadiness(input))).size).toBe(1);
  });
});

describe("prioritiseGaps", () => {
  it("sorts by priority, excludes met skills and caps at 8", () => {
    const skills = Array.from({ length: 12 }, (_, i) => s({ skillId: `k${i}`, evidenceLevel: i % 4, importance: i % 2 ? "nice" : "must" }));
    const gaps = prioritiseGaps(skills);
    expect(gaps.length).toBeLessThanOrEqual(8);
    expect(gaps.every((g) => g.coverage < 1)).toBe(true);
    for (let i = 1; i < gaps.length; i++) expect(gaps[i - 1].priority).toBeGreaterThanOrEqual(gaps[i].priority);
  });

  it("returns nothing when all skills are met", () => {
    expect(prioritiseGaps([s({}), s({ skillId: "b" })])).toEqual([]);
  });
});
