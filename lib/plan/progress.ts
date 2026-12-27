import { prisma } from "@/lib/db";

export const taskKey = (planId: string, week: number, index: number) => "task:" + planId + ":" + week + ":" + index;

export async function completedTasks(userId: string, planId: string) {
  const rows = await prisma.event.findMany({
    where: { userId, name: "plan_task_done", id: { startsWith: "task:" + planId + ":" } },
    select: { id: true },
  });
  return new Set(rows.map((r) => r.id));
}
