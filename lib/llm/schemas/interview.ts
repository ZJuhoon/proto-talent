import { z } from "zod";

export const QuestionTypeSchema = z.enum(["behavioural", "technical", "resume"]);
export type QuestionType = z.infer<typeof QuestionTypeSchema>;

export const InterviewQuestionsSchema = z
  .object({
    questions: z
      .array(z.object({ type: QuestionTypeSchema, skill_id: z.string().nullable(), question: z.string().min(10) }))
      .length(6),
  })
  .refine((q) => {
    const count = (t: QuestionType) => q.questions.filter((x) => x.type === t).length;
    return count("behavioural") === 2 && count("technical") === 3 && count("resume") === 1;
  }, "Need exactly 2 behavioural, 3 technical and 1 resume question");
export type InterviewQuestions = z.infer<typeof InterviewQuestionsSchema>;

export const FollowUpSchema = z.object({ follow_up: z.string().min(5) });

const Dim = z.object({ score: z.number().int().min(1).max(5), justification: z.string().min(5) });
export const TurnScoreSchema = z.object({ relevance: Dim, depth: Dim, structure: Dim, accuracy: Dim });
export type TurnScore = z.infer<typeof TurnScoreSchema>;

export const InterviewSummarySchema = z.object({
  strengths: z.array(z.string()).min(1),
  main_issues: z.array(z.string()).min(1),
  improved_sample_answer: z.object({ question_index: z.number().int().min(0), answer: z.string() }),
});
export type InterviewSummary = z.infer<typeof InterviewSummarySchema>;
