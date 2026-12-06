import { PlanSchema, type PlanOutput } from "../schemas/plan";
import { JSON_RULES, type LlmTask } from "../task";
import { getSkill, skillName, type RoleTaxonomy } from "@/lib/skills/taxonomy";

export const PROMPT_VERSION = "plan@1";

export interface PlanGap {
  skillId: string;
  importance: "must" | "nice";
  requiredLevel: number;
  evidenceLevel: number;
}

interface Input {
  role: RoleTaxonomy;
  gaps: PlanGap[];
  weeklyHours: number;
}

export function planWeeks(gapCount: number, weeklyHours: number): number {
  const base = Math.ceil(gapCount / 2);
  const adjusted = weeklyHours < 8 ? base + 1 : weeklyHours > 15 ? base - 1 : base;
  return Math.max(2, Math.min(4, adjusted));
}

const PROJECTS: Record<string, { title: string; description: string; hint: string }> = {
  data_analyst: {
    title: "Public-data insight dashboard",
    description: "Pick a Singapore open dataset (e.g. transport or housing), clean it, answer three business questions with SQL and Python, and publish a dashboard with a one-page findings write-up.",
    hint: "Analysed [Please add: dataset size] records of public data with SQL and Python and built a dashboard answering 3 business questions.",
  },
  backend_engineer: {
    title: "Production-style REST service",
    description: "Build a small REST API (e.g. a booking or inventory service) with a relational database, automated tests, input validation, authentication and a Docker setup; document the endpoints in a README.",
    hint: "Built a REST API with [Please add: number] endpoints, automated tests and Docker, documented for other developers.",
  },
  business_ops: {
    title: "Process improvement case study",
    description: "Map a real process you know (a club event, part-time job workflow), measure where time is lost, redesign it, build a KPI tracker in a spreadsheet and write an SOP for the new process.",
    hint: "Mapped and redesigned a [Please add: process name] process, built a KPI tracker and wrote the SOP.",
  },
};

export const planTask: LlmTask<Input, PlanOutput> = {
  name: "plan",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: PlanSchema,
  maxTokens: 8000,
  temperature: 0.4,
  system: `You design short, realistic gap-closing plans for fresh graduates targeting their first tech-related job.
Rules:
- 2–4 weeks; total task hours per week must not exceed the student's weekly hours.
- Each week: "focus_skills" (skill_ids from the gap list), a one-sentence "goal", concrete "tasks" with estimated "hours" and search "keywords".
- At least one week must include a "portfolio_project" the student can put on their resume; otherwise set it to null.
- NEVER include URLs, website names, course names or book titles. Give topics and search keywords only.
- "resume_bullet_hint" must use placeholders like [Please add: number] instead of invented results.
Schema: {"weeks":[{"week":1,"focus_skills":[skill_id],"goal":string,"tasks":[{"title","hours","keywords":[string]}],"portfolio_project":{"title","description","skills_demonstrated":[string],"resume_bullet_hint"}|null}]}
${JSON_RULES}`,
  buildUser: ({ role, gaps, weeklyHours }) =>
    `Target role: ${role.title}\nWeekly hours available: ${weeklyHours}\nSuggested number of weeks: ${planWeeks(gaps.length, weeklyHours)}\nPrioritised gaps (highest first):\n${gaps
      .map((g) => `- ${g.skillId} (${skillName(g.skillId)}): ${g.importance}, evidence ${g.evidenceLevel} / required ${g.requiredLevel}`)
      .join("\n")}`,
  mock: ({ role, gaps, weeklyHours }) => {
    const weeks = planWeeks(gaps.length, weeklyHours);
    const ids = gaps.length ? gaps.map((g) => g.skillId) : role.skills.slice(0, 2).map((s) => s.id);
    const perWeek = Math.max(1, Math.ceil(ids.length / weeks));
    const project = PROJECTS[role.roleKey];
    return {
      weeks: Array.from({ length: weeks }, (_, i) => {
        const isLast = i === weeks - 1;
        const focus = ids.slice(i * perWeek, (i + 1) * perWeek);
        const focusSkills = focus.length ? focus : ids.slice(0, 1);
        const studyHours = isLast ? Math.max(1, Math.round(weeklyHours * 0.3)) : weeklyHours;
        const perTask = Math.max(0.5, Math.round((studyHours / (focusSkills.length * 2)) * 2) / 2);
        return {
          week: i + 1,
          focus_skills: focusSkills,
          goal: isLast
            ? `Finish and publish the portfolio project, applying ${focusSkills.map(skillName).join(" and ")}.`
            : `Build working, demonstrable ability in ${focusSkills.map(skillName).join(" and ")}.`,
          tasks: focusSkills.flatMap((id) => {
            const kw = getSkill(id)?.keywords.slice(0, 4) ?? [id];
            return [
              { title: `Learn the fundamentals of ${skillName(id)} and take notes on key concepts`, hours: perTask, keywords: kw },
              { title: `Complete 3 hands-on exercises applying ${skillName(id)}; save them in a public repo or folder`, hours: perTask, keywords: [...kw.slice(0, 2), "exercises", "practice"] },
            ];
          }),
          portfolio_project: isLast
            ? { title: project.title, description: project.description, skills_demonstrated: ids.map(skillName), resume_bullet_hint: project.hint }
            : null,
        };
      }),
    };
  },
};
