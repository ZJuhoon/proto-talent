import { InterviewSummarySchema, type InterviewSummary, type TurnScore } from "../schemas/interview";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";

export const PROMPT_VERSION = "interview-summary@1";

interface Input {
  turns: { index: number; type: string; question: string; answer: string; scores: TurnScore }[];
}

const DIMS = ["relevance", "depth", "structure", "accuracy"] as const;

export const interviewSummaryTask: LlmTask<Input, InterviewSummary> = {
  name: "interview_summary",
  tier: "main",
  promptVersion: PROMPT_VERSION,
  schema: InterviewSummarySchema,
  maxTokens: 4000,
  temperature: 0.4,
  system: `You write the end-of-session feedback for a mock interview. Give 2–3 "strengths", 2–3 "main_issues", and an "improved_sample_answer" for the weakest question (by index). The sample answer must only use facts the student actually mentioned; where a specific detail is missing, write a placeholder like [Please add: specific number] or [your example].
${DATA_RULES}
Schema: {"strengths":[string],"main_issues":[string],"improved_sample_answer":{"question_index":int,"answer":string}}
${JSON_RULES}`,
  buildUser: ({ turns }) =>
    turns
      .map((t) => `Q${t.index} (${t.type}): ${t.question}\n${wrap("answer", t.answer)}\nScores: ${DIMS.map((d) => `${d}=${t.scores[d].score}`).join(", ")}`)
      .join("\n\n"),
  mock: ({ turns }) => {
    const avg = (d: (typeof DIMS)[number]) => turns.reduce((s, t) => s + t.scores[d].score, 0) / Math.max(1, turns.length);
    const ranked = [...DIMS].sort((a, b) => avg(b) - avg(a));
    const LABEL = { relevance: "staying on the question", depth: "technical depth", structure: "answer structure", accuracy: "technical accuracy" };
    const ADVICE = {
      relevance: "Answer the exact question in your first sentence before adding context.",
      depth: "Go one level deeper: name the tool, explain why you chose it, and what trade-off you made.",
      structure: "Use STAR for behavioural answers (Situation, Task, Action, Result) and numbered steps for technical ones.",
      accuracy: "Review core concepts for your gap skills; when unsure, state assumptions explicitly.",
    };
    const qScore = (t: Input["turns"][number]) => DIMS.reduce((s, d) => s + t.scores[d].score, 0) / 4;
    const weakest = [...turns].sort((a, b) => qScore(a) - qScore(b))[0];
    return {
      strengths: [`Your relative strength was ${LABEL[ranked[0]]} (avg ${avg(ranked[0]).toFixed(1)}/5).`, `You completed all ${turns.length} questions.`],
      main_issues: ranked.slice(-2).reverse().map((d) => `${LABEL[d]} (avg ${avg(d).toFixed(1)}/5): ${ADVICE[d]}`),
      improved_sample_answer: {
        question_index: weakest?.index ?? 0,
        answer:
          weakest?.type === "technical"
            ? "First, I would clarify the requirement and assumptions: [state them]. Then I would [step 1 using the right tool/concept], followed by [step 2], because [reason / trade-off]. Finally, I would verify the result by [test or check]. In my own work, I did something similar when [your example from your resume]."
            : "Situation: [where and when, from your own experience]. Task: [what you were responsible for]. Action: I [two or three specific things you did]. Result: [Please add: specific number or outcome], and I learned [one lesson you would apply in this role].",
      },
    };
  },
};
