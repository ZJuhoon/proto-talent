// Interview state machine (SKILL.md §5.5). Pure: no DB or LLM access.
import type { TurnScore } from "@/lib/llm/schemas/interview";

export const QUESTIONS_PER_SESSION = 6;
export const MAX_FOLLOW_UPS = 2;
export const MIN_ANSWER_WORDS = 30;

export type FollowUpReason = "too_short" | "evasive";

export interface Exchange {
  role: "interviewer" | "student";
  text: string;
}

const EVASIVE = [
  /\bi (?:really )?(?:don'?t|do not) know\b/i,
  /\bno idea\b/i,
  /\bnot sure\b/i,
  /\bpass\b/i,
  /\bskip\b/i,
  /\bnever (?:done|used|tried) (?:it|that|this)\b/i,
  /\bcan'?t (?:answer|remember)\b/i,
  /\bn\/?a\b/i,
];

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function followUpReason(answer: string): FollowUpReason | null {
  const words = wordCount(answer);
  // Evasion only counts when the reply is short; a long answer that says "not sure" once is fine.
  if (words < 60 && EVASIVE.some((re) => re.test(answer))) return "evasive";
  if (words < MIN_ANSWER_WORDS) return "too_short";
  return null;
}

export type Decision = { kind: "follow_up"; reason: FollowUpReason } | { kind: "score" };

/** After a student reply: ask a follow-up (max 2 per question) or score and move on. */
export function decide(followUpCount: number, latestReply: string): Decision {
  const reason = followUpReason(latestReply);
  if (reason && followUpCount < MAX_FOLLOW_UPS) return { kind: "follow_up", reason };
  return { kind: "score" };
}

export function studentAnswer(exchanges: Exchange[]): string {
  return exchanges.filter((e) => e.role === "student").map((e) => e.text).join("\n\n");
}

const DIMS = ["relevance", "depth", "structure", "accuracy"] as const;

/** Question score = mean of the four dimensions. */
export function questionScore(s: TurnScore): number {
  return DIMS.reduce((sum, d) => sum + s[d].score, 0) / DIMS.length;
}

/** Session score = mean across scored questions (null when none). */
export function sessionScore(scores: TurnScore[]): number | null {
  if (scores.length === 0) return null;
  return scores.reduce((sum, s) => sum + questionScore(s), 0) / scores.length;
}
