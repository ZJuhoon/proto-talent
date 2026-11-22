import { z } from "zod";

export const ParsedJdSchema = z.object({
  job_title: z.string(),
  requirements: z
    .array(
      z.object({
        skill_id: z.string(),
        requirement_text: z.string().min(1),
        importance: z.enum(["must", "nice"]),
        required_level: z.number().int().min(1).max(6),
      }),
    )
    .min(1),
  unmapped_skills: z.array(z.object({ text: z.string(), importance: z.enum(["must", "nice"]) })),
});
export type ParsedJd = z.infer<typeof ParsedJdSchema>;
