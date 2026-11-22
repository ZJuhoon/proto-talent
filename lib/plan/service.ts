import { prisma } from "@/lib/db";
import { runTask } from "@/lib/llm/client";
import { planTask } from "@/lib/llm/prompts/plan";
import { getRole } from "@/lib/skills/taxonomy";
import { track } from "@/lib/events";
import type { GapRecord } from "@/lib/diagnosis/service";

export async function createPlan(diagnosisId: string, userId: string) {
  const existing = await prisma.plan.findFirst({ where: { diagnosisId }, orderBy: { createdAt: "desc" } });
  if (existing) return existing.id;
  const d = await prisma.diagnosis.findUniqueOrThrow({ where: { id: diagnosisId }, include: { targetJob: true } });
  const gaps = JSON.parse(d.gapsJson) as GapRecord[];
  const result = await runTask(
    planTask,
    { role: getRole(d.targetJob.roleKey), gaps, weeklyHours: d.targetJob.weeklyHours },
    { userId, diagnosisId },
  );
  const plan = await prisma.plan.create({
    data: {
      diagnosisId, weeks: result.data.weeks.length, planJson: JSON.stringify(result.data),
      modelVersion: result.modelVersion, promptVersion: result.promptVersion,
    },
  });
  await track(userId, "plan_generated", { diagnosisId, weeks: plan.weeks });
  return plan.id;
}
