// Read-side helpers that turn stored JSON into typed view data for pages.
import type { GapRecord, SkillAssessmentRecord } from "@/lib/diagnosis/service";
import type { ParsedJd } from "@/lib/llm/schemas/jd";
import type { ParsedResume } from "@/lib/llm/schemas/resume";
import type { RewriteOutput } from "@/lib/llm/schemas/rewrite";
import type { PlanOutput } from "@/lib/llm/schemas/plan";
import type { InterviewSummary, TurnScore } from "@/lib/llm/schemas/interview";
import type { Diagnosis, TargetJob, Resume } from "@prisma/client";

export function diagnosisView(d: Diagnosis & { targetJob: TargetJob; resume: Resume }) {
  return {
    gaps: JSON.parse(d.gapsJson) as GapRecord[],
    skills: JSON.parse(d.skillAssessmentsJson) as SkillAssessmentRecord[],
    recommendations: JSON.parse(d.recommendationsJson) as string[],
    jd: JSON.parse(d.targetJob.parsedJson) as ParsedJd,
    resume: JSON.parse(d.resume.parsedJson) as ParsedResume,
    rewrite: d.rewriteJson ? (JSON.parse(d.rewriteJson) as RewriteOutput & { rejected: number }) : null,
  };
}

export const parsePlan = (json: string) => JSON.parse(json) as PlanOutput;
export const parseScores = (json: string | null) => (json ? (JSON.parse(json) as TurnScore) : null);
export const parseSummary = (json: string | null) => (json ? (JSON.parse(json) as InterviewSummary) : null);
