import { InterviewQuestionsSchema, type InterviewQuestions } from "../schemas/interview";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import { hash, splitSections } from "../mock";
import { skillName, type RoleTaxonomy } from "@/lib/skills/taxonomy";

export const PROMPT_VERSION = "interview-questions@1";

interface Input {
  role: RoleTaxonomy;
  gapSkillIds: string[];
  resumeText: string;
  seed: string;
}

const BEHAVIOURAL = [
  "Tell me about a time you had to learn a new tool or skill quickly. How did you approach it?",
  "Describe a situation where you disagreed with a teammate. What did you do and what was the outcome?",
  "Tell me about a project that did not go as planned. What happened and what did you learn?",
  "Give an example of when you had to manage several deadlines at once. How did you prioritise?",
];

const TECHNICAL: Record<string, string> = {
  sql: "Given tables orders(id, customer_id, amount, created_at) and customers(id, country), how would you find the top 5 countries by total order amount last month? Explain your query.",
  python_data: "You receive a CSV with duplicate rows and missing values in a numeric column. Walk me through how you would clean it with pandas and why.",
  spreadsheets: "How would you build a spreadsheet that summarises monthly sales by region and flags regions below target? Which functions or features would you use?",
  data_visualisation: "You need to show how weekly sales changed across 4 product categories over a year. Which chart would you choose and why?",
  bi_dashboards: "A manager asks for a dashboard to track store performance. How would you decide which metrics and views to include?",
  statistics: "Explain the difference between correlation and causation, and how you would test whether a difference between two groups is significant.",
  ab_testing: "How would you design an A/B test for a new checkout button? What would you measure and how long would you run it?",
  data_cleaning: "What checks would you run on a new dataset before analysing it, and how would you handle the issues you find?",
  stakeholder_communication: "How would you explain a surprising, negative finding to a non-technical manager?",
  programming: "Walk me through how you would structure a small backend service in your strongest language: folders, layers, and error handling.",
  api_design: "Design the REST endpoints for a simple room-booking service. How would you handle double bookings and errors?",
  data_modelling: "How would you model users, rooms and bookings in a relational database? What keys and constraints would you add?",
  version_control: "Describe your Git workflow when working on a feature with a team, including how you handle merge conflicts.",
  testing: "What is the difference between unit and integration tests? Give an example of each for a booking API.",
  containers_cloud: "What problem does Docker solve, and how would you deploy a containerised API to the cloud?",
  system_design: "An API endpoint is slow because it hits the database on every request. How would you speed it up, and what trade-offs come with caching?",
  dsa: "How would you check whether a string has all unique characters? What is the time and space complexity of your approach?",
  security_basics: "How would you store user passwords securely and protect an API from unauthorised access?",
  process_improvement: "A team's order-processing takes 3 days but should take 1. How would you find out where time is lost and fix it?",
  data_analysis_ops: "Which KPIs would you track for a customer support team, and how would you report them weekly?",
  project_coordination: "You are coordinating a project with three teams and the timeline slips. What do you do?",
  crm_tools: "How would you use a CRM to make sure no customer follow-up is missed?",
  documentation: "How would you write an SOP that a new hire could follow without asking questions?",
  problem_solving: "Walk me through how you would structure a root-cause analysis for a rise in late deliveries.",
};

export const interviewQuestionsTask: LlmTask<Input, InterviewQuestions> = {
  name: "interview_questions",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: InterviewQuestionsSchema,
  maxTokens: 4000,
  temperature: 0.4,
  system: `You are an interviewer for entry-level tech roles in Singapore. Write exactly 6 interview questions:
- 2 "behavioural" (skill_id null);
- 3 "technical", prioritising the gap skills listed (set skill_id), pitched at a fresh-graduate level;
- 1 "resume" deep-dive about a specific project or experience in the resume (skill_id null).
${DATA_RULES}
Schema: {"questions":[{"type":"behavioural"|"technical"|"resume","skill_id":string|null,"question":string}]}
${JSON_RULES}`,
  buildUser: ({ role, gapSkillIds, resumeText }) =>
    `Target role: ${role.title}\nGap skills (highest priority first): ${gapSkillIds.map((id) => `${id} (${skillName(id)})`).join(", ") || "none"}\nOther role skills: ${role.skills.map((s) => s.id).join(", ")}\n\n${wrap("resume", resumeText)}`,
  mock: ({ role, gapSkillIds, resumeText, seed }) => {
    const h = hash(seed);
    const b1 = BEHAVIOURAL[h % BEHAVIOURAL.length];
    const b2 = BEHAVIOURAL[(h + 1) % BEHAVIOURAL.length];
    const techIds = [...gapSkillIds, ...role.skills.map((s) => s.id)].filter((id, i, a) => a.indexOf(id) === i).slice(0, 3);
    const lines = splitSections(resumeText);
    const anchor = lines.find((l) => l.section === "projects") ?? lines.find((l) => l.section === "experience") ?? lines[0];
    const snippet = anchor ? anchor.text.split(" — ")[0] : "your most recent project";
    return {
      questions: [
        { type: "behavioural", skill_id: null, question: b1 },
        ...techIds.map((id) => ({
          type: "technical" as const,
          skill_id: id,
          question: TECHNICAL[id] ?? `How have you applied ${skillName(id)}, and how would you use it in this role?`,
        })),
        { type: "behavioural", skill_id: null, question: b2 },
        { type: "resume", skill_id: null, question: `Your resume mentions "${snippet}". What exactly was your contribution, what was hardest, and what would you do differently?` },
      ],
    };
  },
};
