import { TurnScoreSchema, type TurnScore, type QuestionType } from "../schemas/interview";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import { getSkill } from "@/lib/skills/taxonomy";
import { hasKeyword, wordCount } from "../mock";

export const PROMPT_VERSION = "interview-score@1";

interface Input {
  questionType: QuestionType;
  skillId: string | null;
  question: string;
  answer: string; // all student replies to this question, follow-ups included
}

function quote(answer: string): string {
  const words = answer.trim().split(/\s+/);
  return `"${words.slice(0, 12).join(" ")}${words.length > 12 ? "…" : ""}"`;
}

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

export const interviewScoreTask: LlmTask<Input, TurnScore> = {
  name: "interview_score",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: TurnScoreSchema,
  maxTokens: 2000,
  temperature: 0,
  system: `You score one interview answer from a fresh graduate. Score each dimension 1–5:
- relevance: did it answer the actual question;
- depth: enough technical detail or reasoning;
- structure: STAR (Situation, Task, Action, Result) for behavioural/resume questions; clear logical steps for technical ones;
- accuracy: technical content is correct (for behavioural questions: claims are plausible and consistent).
Each "justification" is ONE sentence and must quote words from the student's answer in double quotes.
${DATA_RULES}
Schema: {"relevance":{"score","justification"},"depth":{...},"structure":{...},"accuracy":{...}}
${JSON_RULES}`,
  buildUser: ({ questionType, question, answer }) => `Question type: ${questionType}\nQuestion: ${question}\n${wrap("answer", answer)}`,
  mock: ({ questionType, skillId, question, answer }) => {
    const words = wordCount(answer);
    const q = quote(answer);
    const qWords = new Set(question.toLowerCase().match(/[a-z]{5,}/g) ?? []);
    const overlap = (answer.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((w) => qWords.has(w)).length;
    const skill = skillId ? getSkill(skillId) : undefined;
    const techHits = skill ? skill.keywords.filter((k) => hasKeyword(answer, k)).length : 0;
    const starHits = ["situation", "task", "when", "i decided", "i built", "i led", "result", "learned", "outcome", "because"].filter((k) => answer.toLowerCase().includes(k)).length;
    const logicHits = ["first", "then", "because", "so that", "finally", "trade-off", "for example", "instead"].filter((k) => answer.toLowerCase().includes(k)).length;

    const relevance = clamp(1.5 + Math.min(overlap, 4) * 0.6 + (words > 40 ? 1 : 0));
    const depth = clamp(1 + words / 45 + techHits * 0.5);
    const structure = clamp(1.5 + (questionType === "technical" ? logicHits : starHits) * 0.7);
    const accuracy = clamp(questionType === "technical" ? 2 + techHits * 0.8 + (words > 60 ? 0.5 : 0) : 3 + (words > 60 ? 1 : 0));
    const level = (n: number) => (n >= 4 ? "strong" : n === 3 ? "adequate" : "weak");
    return {
      relevance: { score: relevance, justification: `Relevance is ${level(relevance)}: the answer ${q} ${overlap > 1 ? "addresses the question's key terms" : "only loosely connects to what was asked"}.` },
      depth: { score: depth, justification: `Depth is ${level(depth)}: ${q} ${words < 40 ? "gives little detail" : "includes some concrete detail"}${techHits ? " and uses relevant technical terms" : ""}.` },
      structure: { score: structure, justification: questionType === "technical" ? `Logical flow is ${level(structure)} in ${q}${logicHits ? ", with clear steps" : "; steps could be made explicit"}.` : `STAR structure is ${level(structure)} in ${q}${starHits >= 3 ? "" : "; the situation, actions or result could be clearer"}.` },
      accuracy: { score: accuracy, justification: `Accuracy appears ${level(accuracy)} based on ${q}${questionType === "technical" && !techHits ? "; key technical concepts are missing" : ""}.` },
    };
  },
};
