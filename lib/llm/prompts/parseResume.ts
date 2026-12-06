import { ParsedResumeSchema, type ParsedResume } from "../schemas/resume";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import { splitSections } from "../mock";

export const PROMPT_VERSION = "parse-resume@1";

export const parseResumeTask: LlmTask<{ resumeText: string }, ParsedResume> = {
  name: "parse_resume",
  tier: "light",
  promptVersion: PROMPT_VERSION,
  schema: ParsedResumeSchema,
  maxTokens: 8000,
  temperature: 0,
  system: `You structure fresh-graduate resumes for a job-readiness tool.
${DATA_RULES}
Extract: education, experience, projects, skills, certifications. For every item include "source_quote": a verbatim, contiguous snippet copied exactly from the resume (same spelling, punctuation and spacing). Never invent or embellish content. If a section is absent, return an empty array.
Schema: {"education":[{"title","detail","source_quote"}],"experience":[...same],"projects":[...same],"skills":[{"name","source_quote"}],"certifications":[...same]}
${JSON_RULES}`,
  buildUser: ({ resumeText }) => wrap("resume", resumeText),
  mock: ({ resumeText }) => {
    const lines = splitSections(resumeText);
    const items = (section: string) =>
      lines.filter((l) => l.section === section).map((l) => {
        const [title, ...rest] = l.text.split(/ — | – |, (?=\d{4})/);
        return { title: title.trim(), detail: rest.join(" — ").trim(), source_quote: l.text };
      });
    const skills = lines
      .filter((l) => l.section === "skills")
      .flatMap((l) => l.text.split(/,|;/).map((s) => s.trim()).filter(Boolean).map((name) => ({ name, source_quote: l.text })));
    return {
      education: items("education"),
      experience: items("experience"),
      projects: items("projects"),
      skills,
      certifications: items("certifications"),
    };
  },
};
