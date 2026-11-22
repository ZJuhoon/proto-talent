import { z } from "zod";

export const EvidenceAssessmentSchema = z.object({
  assessments: z.array(
    z.object({
      skill_id: z.string(),
      evidence_level: z.number().int().min(0).max(6),
      evidence_quotes: z.array(z.string()),
      confidence: z.enum(["low", "medium", "high"]),
      rationale: z.string(),
    }),
  ),
  recommendations: z.array(z.string()).length(3),
});
export type EvidenceAssessment = z.infer<typeof EvidenceAssessmentSchema>;
