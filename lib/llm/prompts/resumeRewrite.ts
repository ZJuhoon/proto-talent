import { RewriteSchema, type RewriteOutput } from "../schemas/rewrite";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import { splitSections } from "../mock";
import type { RoleTaxonomy } from "@/lib/skills/taxonomy";

export const PROMPT_VERSION = "resume-rewrite@1";

export const NUMBER_PLACEHOLDER = "[Please add: specific number]";

interface Input {
  resumeText: string;
  role: RoleTaxonomy;
}

const WEAK: [RegExp, string][] = [
  [/^helped (prepare|build|create|write)\b/i, "$1"],
  [/^helped\b/i, "Supported"],
  [/^participated in\b/i, "Took part in"],
  [/^responsible for\b/i, "Owned"],
  [/^worked on\b/i, "Delivered"],
  [/^handled\b/i, "Resolved"],
];

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const resumeRewriteTask: LlmTask<Input, RewriteOutput> = {
  name: "resume_rewrite",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: RewriteSchema,
  maxTokens: 4000,
  temperature: 0,
  system: `You suggest rewrites of resume bullets for a fresh graduate targeting a specific role.
${DATA_RULES}
Strict rules:
- Rewrite wording and structure only, ideally into "action verb + what + result" form.
- NEVER add experience, numbers, companies, tools or skills that are not already in the resume.
- Where a number would help but none is given, insert exactly "${NUMBER_PLACEHOLDER}".
- "original" must be copied verbatim from the resume. Give up to 6 suggestions for the bullets that would benefit most.
Schema: {"suggestions":[{"original","rewritten","reason"}]}
${JSON_RULES}`,
  buildUser: ({ resumeText, role }) => `Target role: ${role.title}\n${wrap("resume", resumeText)}`,
  mock: ({ resumeText }) => {
    const lines = splitSections(resumeText).filter((l) => l.section === "experience" || l.section === "projects");
    const suggestions = lines
      // Skip short lines and role/date headers such as "Intern, Example Co, 2024".
      .filter((l) => l.text.split(" ").length >= 5 && !(/\b(19|20)\d{2}\b/.test(l.text) && !/\.$/.test(l.text)))
      .slice(0, 6)
      .map((l) => {
        const [head, body] = l.text.includes(" — ") ? l.text.split(" — ", 2) : [null, l.text];
        let rewritten = body.trim().replace(/\.$/, "");
        let reason = "";
        for (const [re, rep] of WEAK) {
          if (re.test(rewritten)) {
            rewritten = capitalise(rewritten.replace(re, rep));
            reason = "Lead with a strong action verb that shows your own contribution. ";
            break;
          }
        }
        if (!/\d/.test(rewritten)) {
          rewritten += `, achieving ${NUMBER_PLACEHOLDER}`;
          reason += "Add a measurable result so recruiters can see impact.";
        } else {
          reason += "Already quantified — keep the number prominent.";
        }
        return { original: l.text, rewritten: head ? `${head} — ${rewritten}.` : `${rewritten}.`, reason: reason.trim() };
      });
    return { suggestions };
  },
};
