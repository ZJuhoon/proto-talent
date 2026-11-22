import { z } from "zod";

const NO_URL = (s: string) => !/https?:\/\/|www\./i.test(s);

export const PlanSchema = z
  .object({
    weeks: z
      .array(
        z.object({
          week: z.number().int().min(1).max(4),
          focus_skills: z.array(z.string()).min(1),
          goal: z.string().refine(NO_URL, "No links allowed"),
          tasks: z
            .array(
              z.object({
                title: z.string().refine(NO_URL, "No links allowed"),
                hours: z.number().min(0.5).max(40),
                keywords: z.array(z.string()),
              }),
            )
            .min(1),
          portfolio_project: z
            .object({
              title: z.string(),
              description: z.string().refine(NO_URL, "No links allowed"),
              skills_demonstrated: z.array(z.string()),
              resume_bullet_hint: z.string(),
            })
            .nullable(),
        }),
      )
      .min(2)
      .max(4),
  })
  .refine((p) => p.weeks.some((w) => w.portfolio_project), "Plan must include at least one portfolio project");
export type PlanOutput = z.infer<typeof PlanSchema>;
