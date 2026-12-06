import { ParsedJdSchema, type ParsedJd } from "../schemas/jd";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import { matchesSkill } from "../mock";
import type { RoleTaxonomy } from "@/lib/skills/taxonomy";

export const PROMPT_VERSION = "parse-jd@1";

interface Input {
  jdText: string;
  role: RoleTaxonomy;
}

export const parseJdTask: LlmTask<Input, ParsedJd> = {
  name: "parse_jd",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: ParsedJdSchema,
  maxTokens: 6000,
  temperature: 0,
  system: `You extract skill requirements from job descriptions for entry-level tech roles in Singapore.
${DATA_RULES}
For each distinct skill requirement:
- map it to exactly one "skill_id" from the provided taxonomy (use each skill_id at most once);
- copy "requirement_text" verbatim from the JD;
- set "importance": "must" if the JD states or clearly implies it is required, "nice" if it is a plus/bonus/preferred;
- set "required_level" 1–6 using the Skills Framework proficiency idea (1 = awareness, 2 = basic supervised use, 3 = independent use, 4 = advanced, 5–6 = expert/leadership). Entry-level JDs are usually 2–3.
Requirements that do not fit any taxonomy skill go into "unmapped_skills".
Schema: {"job_title": string, "requirements":[{"skill_id","requirement_text","importance","required_level"}], "unmapped_skills":[{"text","importance"}]}
${JSON_RULES}`,
  buildUser: ({ jdText, role }) =>
    `Target role: ${role.title}\nTaxonomy (skill_id: name):\n${role.skills.map((s) => `- ${s.id}: ${s.name}`).join("\n")}\n\n${wrap("job_description", jdText)}`,
  mock: ({ jdText, role }) => {
    const lines = jdText.split("\n").map((l) => l.trim()).filter(Boolean);
    const title = lines[0]?.split(/ — | - /)[0] ?? role.title;
    const reqLines = lines.slice(1);
    const used = new Set<string>();
    const mapped = new Set<string>();
    const requirements = [];
    for (const skill of role.skills) {
      const line = reqLines.find((l) => matchesSkill(l, skill));
      if (!line) continue;
      used.add(skill.id);
      mapped.add(line);
      const nice = /nice to have|a plus|bonus|preferred/i.test(line);
      const strong = /strong|advanced|proficien|solid/i.test(line);
      requirements.push({
        skill_id: skill.id,
        requirement_text: line.replace(/^[-•*]\s*/, ""),
        importance: nice ? ("nice" as const) : ("must" as const),
        required_level: Math.min(6, skill.typicalLevel + (strong ? 1 : 0)),
      });
    }
    const unmapped_skills = reqLines
      .filter((l) => /^[-•*]/.test(l) && !mapped.has(l))
      .map((l) => ({ text: l.replace(/^[-•*]\s*/, ""), importance: /nice|plus|bonus|preferred/i.test(l) ? ("nice" as const) : ("must" as const) }));
    return { job_title: title, requirements, unmapped_skills };
  },
};
