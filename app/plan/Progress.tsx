import { revalidatePath } from "next/cache";
import { requireUser, hasConsent } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { taskKey } from "@/lib/plan/progress";
import { parsePlan } from "@/lib/views";

export function TaskToggle({
  planId,
  week,
  index,
  title,
  done,
}: {
  planId: string;
  week: number;
  index: number;
  title: string;
  done: boolean;
}) {
  async function toggle() {
    "use server";
    const user = await requireUser();
    const plan = await prisma.plan.findFirst({ where: { id: planId, diagnosis: { userId: user.id } } });
    if (!plan || !(await hasConsent(user.id))) throw Error("Reload and confirm consent.");
    const task = parsePlan(plan.planJson).weeks[week]?.tasks[index];
    if (!task) throw Error("Task unavailable");
    const where = { id: taskKey(planId, week, index), userId: user.id, name: "plan_task_done" };
    if (done) await prisma.event.deleteMany({ where });
    else await prisma.event.upsert({ where: { id: where.id }, create: where, update: {} });
    revalidatePath("/plan/" + plan.diagnosisId);
    revalidatePath("/home");
  }
  return (
    <form action={toggle}>
      <button
        className="rounded border px-2 py-1 text-xs text-teal-800"
        aria-pressed={done}
        aria-label={(done ? "Undo " : "Complete ") + title}
      >
        {done ? "✓ Done" : "Mark done"}
      </button>
    </form>
  );
}
