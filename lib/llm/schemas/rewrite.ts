import { z } from "zod";

export const RewriteSchema = z.object({
  suggestions: z.array(z.object({ original: z.string(), rewritten: z.string(), reason: z.string() })),
});
export type RewriteOutput = z.infer<typeof RewriteSchema>;
