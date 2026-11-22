// Offline acceptance checks (SKILL.md §12) using the mock provider: 5 fixtures × 3 roles.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROLES } from "@/lib/skills/taxonomy";
import { redactContacts } from "@/lib/privacy/redact";
import { normaliseWhitespace } from "@/lib/parsing/extract";
import { parseJdTask } from "@/lib/llm/prompts/parseJd";
import { parseResumeTask } from "@/lib/llm/prompts/parseResume";
import { diagnoseTask } from "@/lib/llm/prompts/diagnose";
import { planTask } from "@/lib/llm/prompts/plan";
import { resumeRewriteTask } from "@/lib/llm/prompts/resumeRewrite";
import { interviewQuestionsTask } from "@/lib/llm/prompts/interviewQuestions";
import { buildAssessments, buildGaps } from "@/lib/diagnosis/service";
import { computeReadiness } from "@/lib/scoring/readiness";
import { isVerbatim } from "@/lib/diagnosis/quotes";
import { rewriteViolations } from "@/lib/diagnosis/rewriteCheck";
import type { LlmTask } from "@/lib/llm/task";

const dir = path.resolve("fixtures");
const resumes = fs.readdirSync(path.join(dir, "resumes")).filter((f) => f.endsWith(".txt"));
const run = <I, O>(task: LlmTask<I, O>, input: I): O => task.schema.parse(task.mock(input));

function diagnose(resumeFile: string, roleKey: string) {
  const role = ROLES.find((r) => r.roleKey === roleKey)!;
  const resumeText = redactContacts(normaliseWhitespace(fs.readFileSync(path.join(dir, "resumes", resumeFile), "utf8")));
  const jdText = fs.readFileSync(path.join(dir, "jds", `${roleKey}.txt`), "utf8");
  const jd = run(parseJdTask, { jdText, role });
  const evidence = run(diagnoseTask, { resumeText, role, requirements: jd.requirements });
  const skills = buildAssessments(resumeText, jd.requirements, evidence.assessments);
  return { role, resumeText, jd, skills, score: computeReadiness(skills), gaps: buildGaps(skills) };
}

it("has at least 5 fixture resumes", () => expect(resumes.length).toBeGreaterThanOrEqual(5));

describe.each(resumes)("%s", (file) => {
  it.each(ROLES.map((r) => r.roleKey))("full flow for %s", (roleKey) => {
    const { role, resumeText, jd, skills, score, gaps } = diagnose(file, roleKey);
    expect(jd.requirements.length).toBeGreaterThan(0);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
    expect(gaps.length).toBeLessThanOrEqual(8);
    expect(resumeText).not.toMatch(/@example\.com/);

    // Every evidence quote is verbatim resume text.
    for (const s of skills) for (const q of s.evidenceQuotes) expect(isVerbatim(resumeText, q)).toBe(true);

    // Same input three times -> scores within 3 points (identical with the mock).
    const scores = [1, 2, 3].map(() => diagnose(file, roleKey).score);
    expect(Math.max(...scores) - Math.min(...scores)).toBeLessThanOrEqual(3);

    run(parseResumeTask, { resumeText });
    const plan = run(planTask, { role, gaps, weeklyHours: 10 });
    expect(plan.weeks.some((w) => w.portfolio_project)).toBe(true);
    expect(JSON.stringify(plan)).not.toMatch(/https?:\/\//);

    const qs = run(interviewQuestionsTask, { role, gapSkillIds: gaps.map((g) => g.skillId), resumeText, seed: file });
    expect(qs.questions).toHaveLength(6);

    // Rewrite spot check: no fabricated numbers, skills or names.
    const rewrite = run(resumeRewriteTask, { resumeText, role });
    for (const s of rewrite.suggestions) {
      expect(isVerbatim(resumeText, s.original)).toBe(true);
      expect(rewriteViolations(resumeText, s.rewritten)).toEqual([]);
    }
  });
});

describe("quote enforcement", () => {
  it("zeroes evidence whose quotes are not verbatim", () => {
    const [rec] = buildAssessments(
      "Wrote SQL queries in PostgreSQL.",
      [{ skill_id: "sql", requirement_text: "SQL", importance: "must", required_level: 3 }],
      [{ skill_id: "sql", evidence_level: 4, evidence_quotes: ["Led a 10-person SQL team"], confidence: "high", rationale: "" }],
    );
    expect(rec.evidenceLevel).toBe(0);
    expect(rec.evidenceQuotes).toEqual([]);
    expect(rec.droppedQuotes).toBe(1);
  });
});
