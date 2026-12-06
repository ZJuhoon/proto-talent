import { FollowUpSchema } from "../schemas/interview";
import { DATA_RULES, JSON_RULES, wrap, type LlmTask } from "../task";
import type { z } from "zod";

export const PROMPT_VERSION = "interview-followup@1";

interface Input {
  question: string;
  answer: string;
  reason: "too_short" | "evasive";
  followUpNumber: number;
}

export const interviewFollowUpTask: LlmTask<Input, z.infer<typeof FollowUpSchema>> = {
  name: "interview_followup",
  tier: "light",
  promptVersion: PROMPT_VERSION,
  schema: FollowUpSchema,
  maxTokens: 1000,
  temperature: 0.4,
  system: `You are a supportive but rigorous interviewer. The candidate's answer was too short or evasive. Ask ONE follow-up question that pushes for specifics (a concrete example, their own actions, reasoning, or result). Keep it under 40 words. Do not answer for them.
${DATA_RULES}
Schema: {"follow_up": string}
${JSON_RULES}`,
  buildUser: ({ question, answer, reason }) => `Question: ${question}\nWhy a follow-up is needed: ${reason}\n${wrap("answer", answer)}`,
  mock: ({ reason, followUpNumber }) => ({
    follow_up:
      reason === "evasive"
        ? followUpNumber === 1
          ? "That's okay. If you had to figure this out on the job tomorrow, how would you approach it step by step?"
          : "Even a partial answer helps. What is one thing you do know about this, and how would you fill the gaps?"
        : followUpNumber === 1
          ? "Could you expand with a specific example: what was the situation, what did you personally do, and what was the result?"
          : "What would you do differently next time, and why?",
  }),
};
