import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { runTask } from "@/lib/llm/client";
import { parseResumeTask } from "@/lib/llm/prompts/parseResume";
import { parseJdTask } from "@/lib/llm/prompts/parseJd";
import { diagnoseTask } from "@/lib/llm/prompts/diagnose";
import { resumeRewriteTask } from "@/lib/llm/prompts/resumeRewrite";
import { computeReadiness, prioritiseGaps, type SkillAssessmentInput } from "@/lib/scoring/readiness";
import { getRole } from "@/lib/skills/taxonomy";
import { redactContacts } from "@/lib/privacy/redact";
import { encrypt } from "@/lib/privacy/crypto";
import { verbatimQuotes, isVerbatim } from "./quotes";
import { rewriteViolations } from "./rewriteCheck";
import { track } from "@/lib/events";
import type { ParsedJd } from "@/lib/llm/schemas/jd";

export interface SkillAssessmentRecord extends SkillAssessmentInput {
  requirementText: string;
  evidenceQuotes: string[];
  rationale: string;
  coverage: number;
  droppedQuotes: number;
}

export interface GapRecord {
  skillId: string;
  importance: "must" | "nice";
  requiredLevel: number;
  evidenceLevel: number;
  coverage: number;
  priority: number;
  requirementText: string;
  evidenceQuotes: string[];
}

/** Reconcile LLM evidence with the JD requirements and enforce verbatim quotes. */
export function buildAssessments(
  resumeText: string,
  requirements: ParsedJd["requirements"],
  assessments: { skill_id: string; evidence_level: number; evidence_quotes: string[]; confidence: "low" | "medium" | "high"; rationale: string }[],
): SkillAssessmentRecord[] {
  return requirements.map((req) => {
    const a = assessments.find((x) => x.skill_id === req.skill_id);
    const quotes = a ? verbatimQuotes(resumeText, a.evidence_quotes) : [];
    const dropped = (a?.evidence_quotes.length ?? 0) - quotes.length;
    // Untraceable evidence does not count: no verbatim quote -> evidence level 0.
    const evidenceLevel = quotes.length > 0 ? (a?.evidence_level ?? 0) : 0;
    const confidence = a ? a.confidence : "low";
    const coverage = req.required_level > 0 ? Math.min(evidenceLevel / req.required_level, 1) : 1;
    return {
      skillId: req.skill_id,
      importance: req.importance,
      requiredLevel: req.required_level,
      evidenceLevel,
      confidence: evidenceLevel === 0 ? "high" : confidence,
      requirementText: req.requirement_text,
      evidenceQuotes: quotes,
      rationale: a?.rationale ?? "Not assessed.",
      coverage,
      droppedQuotes: dropped,
    };
  });
}

export function buildGaps(skills: SkillAssessmentRecord[]): GapRecord[] {
  return prioritiseGaps(skills).map((g) => {
    const s = skills.find((x) => x.skillId === g.skillId)!;
    return {
      skillId: g.skillId, importance: g.importance, requiredLevel: g.requiredLevel, evidenceLevel: g.evidenceLevel,
      coverage: g.coverage, priority: g.priority, requirementText: s.requirementText, evidenceQuotes: s.evidenceQuotes,
    };
  });
}

interface DiagnoseInput {
  userId: string;
  fileKey: string;
  rawResumeText: string;
  roleKey: string;
  jdText: string;
  weeklyHours: number;
}

export async function createDiagnosis(input: DiagnoseInput): Promise<string> {
  const diagnosisId = crypto.randomUUID();
  const ctx = { userId: input.userId, diagnosisId };
  const role = getRole(input.roleKey);
  const resumeText = redactContacts(input.rawResumeText);
  const jdText = redactContacts(input.jdText);

  const [parsedResume, parsedJd] = await Promise.all([
    runTask(parseResumeTask, { resumeText }, ctx),
    runTask(parseJdTask, { jdText, role }, ctx),
  ]);

  // Only keep requirements that map to this role's taxonomy; the rest are unmapped.
  const known = new Set(role.skills.map((s) => s.id));
  const seen = new Set<string>();
  const requirements = parsedJd.data.requirements.filter((r) => known.has(r.skill_id) && !seen.has(r.skill_id) && seen.add(r.skill_id));
  const unmapped = [
    ...parsedJd.data.unmapped_skills,
    ...parsedJd.data.requirements.filter((r) => !known.has(r.skill_id)).map((r) => ({ text: r.requirement_text, importance: r.importance })),
  ];

  const [evidence, rewrite] = await Promise.all([
    runTask(diagnoseTask, { resumeText, role, requirements }, ctx),
    runTask(resumeRewriteTask, { resumeText, role }, ctx),
  ]);

  const skills = buildAssessments(resumeText, requirements, evidence.data.assessments);
  const readinessScore = computeReadiness(skills);
  const gaps = buildGaps(skills);
  const suggestions = rewrite.data.suggestions.filter(
    (s) => isVerbatim(resumeText, s.original) && rewriteViolations(resumeText, s.rewritten).length === 0,
  );

  const resume = await prisma.resume.create({
    data: { userId: input.userId, fileKey: input.fileKey, rawText: encrypt(resumeText), parsedJson: JSON.stringify(parsedResume.data) },
  });
  const targetJob = await prisma.targetJob.create({
    data: {
      userId: input.userId, roleKey: input.roleKey, jdText, weeklyHours: input.weeklyHours,
      parsedJson: JSON.stringify({ ...parsedJd.data, requirements, unmapped_skills: unmapped }),
    },
  });
  await prisma.diagnosis.create({
    data: {
      id: diagnosisId, userId: input.userId, resumeId: resume.id, targetJobId: targetJob.id, readinessScore,
      gapsJson: JSON.stringify(gaps), skillAssessmentsJson: JSON.stringify(skills),
      recommendationsJson: JSON.stringify(evidence.data.recommendations),
      rewriteJson: JSON.stringify({ suggestions, rejected: rewrite.data.suggestions.length - suggestions.length, promptVersion: rewrite.promptVersion }),
      modelVersion: evidence.modelVersion, promptVersion: evidence.promptVersion,
    },
  });
  await track(input.userId, "diagnosis_completed", { diagnosisId, roleKey: input.roleKey, readinessScore });
  return diagnosisId;
}
