import { z } from "zod";

const Item = z.object({
  title: z.string(),
  detail: z.string().default(""),
  source_quote: z.string().min(1),
});

export const ParsedResumeSchema = z.object({
  education: z.array(Item),
  experience: z.array(Item),
  projects: z.array(Item),
  skills: z.array(z.object({ name: z.string(), source_quote: z.string().min(1) })),
  certifications: z.array(Item),
});
export type ParsedResume = z.infer<typeof ParsedResumeSchema>;
