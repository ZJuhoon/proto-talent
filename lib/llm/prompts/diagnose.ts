import { EvidenceAssessmentSchema, type EvidenceAssessment } from "../schemas/diagnosis";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import { evidenceFor, splitSections } from "../mock";
import { getSkill, skillName, type RoleTaxonomy } from "@/lib/skills/taxonomy";
import type { ParsedJd } from "../schemas/jd";
import { prioritiseGaps } from "@/lib/scoring/readiness";

export const PROMPT_VERSION = "diagnose@1";

interface Input {
  resumeText: string;
  role: RoleTaxonomy;
  requirements: ParsedJd["requirements"];
}

export const diagnoseTask: LlmTask<Input, EvidenceAssessment> = {
  name: "diagnose",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: EvidenceAssessmentSchema,
  maxTokens: 8000,
  temperature: 0,
  system: `You are an evidence assessor for a job-readiness diagnosis. You do NOT compute any score; you only judge evidence.
${DATA_RULES}
For EACH listed JD skill requirement, look for evidence in the resume and output:
- "evidence_level" 0–6 (0 = no evidence; 1 = only listed as a skill or coursework; 2 = used in a small/guided project; 3 = used independently in a substantial project or internship; 4 = repeated applied use with results; 5–6 = professional depth, rare for fresh graduates);
- "evidence_quotes": verbatim, contiguous snippets copied exactly from the resume (character-for-character). Use [] if there is no evidence. Never paraphrase inside a quote;
- "confidence": "high" | "medium" | "low" in your judgement;
- "rationale": one sentence.
Then give "recommendations": exactly 3 short, concrete actions the student should take first, based on the biggest gaps.
Schema: {"assessments":[{"skill_id","evidence_level","evidence_quotes":[string],"confidence","rationale"}],"recommendations":[string,string,string]}
${JSON_RULES}`,
  buildUser: ({ resumeText, role, requirements }) =>
    `Target role: ${role.title}\nJD skill requirements:\n${requirements
      .map((r) => `- ${r.skill_id} (${skillName(r.skill_id)}), importance=${r.importance}, required_level=${r.required_level}: "${r.requirement_text}"`)
      .join("\n")}\n\n${wrap("resume", resumeText)}`,
  mock: ({ resumeText, requirements }) => {
    const lines = splitSections(resumeText);
    const assessments = requirements.map((r) => {
      const skill = getSkill(r.skill_id);
      const ev = skill ? evidenceFor(lines, skill) : { level: 0, quotes: [], confidence: "low" as const };
      return {
        skill_id: r.skill_id,
        evidence_level: ev.level,
        evidence_quotes: [...ev.quotes],
        confidence: ev.confidence,
        rationale: ev.level === 0 ? "No mention of this skill was found in the resume." : `Found ${ev.quotes.length} relevant resume line(s).`,
      };
    });
    const gaps = prioritiseGaps(
      assessments.map((a) => {
        const r = requirements.find((x) => x.skill_id === a.skill_id)!;
        return { skillId: a.skill_id, importance: r.importance, requiredLevel: r.required_level, evidenceLevel: a.evidence_level, confidence: a.confidence };
      }),
    );
    const top = gaps.slice(0, 3).map((g) => skillName(g.skillId));
    const recommendations = [
      top[0] ? `Close your biggest gap first: build hands-on evidence of ${top[0]} with a small project you can describe on your resume.` : "Your evidence covers the JD well — focus on interview practice and quantifying results.",
      top[1] ? `Add a concrete, verifiable example of ${top[1]} (what you did, the tool, the outcome).` : "Rewrite your strongest bullets in action + result form.",
      top[2] ? `Prepare to discuss ${top[2]} in interviews, even at a basic level.` : "Tailor your resume keywords to the exact wording in this JD.",
    ];
    return { assessments, recommendations };
  },
};
