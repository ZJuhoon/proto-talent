import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { Card, PageHeader } from "@/components/ui";
import { OutcomeForm } from "./OutcomeForm";

export default async function OutcomePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ day?: string }> }) {
  const { id } = await params;
  const day = (await searchParams).day === "45" ? 45 : 14;
  const user = await requireUser();
  const d = await prisma.diagnosis.findUnique({ where: { id } });
  if (!d || d.userId !== user.id) notFound();
  const existing = await prisma.outcome.findFirst({ where: { diagnosisId: id, checkpointDay: day } });
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader eyebrow={`Day-${day} check-in`} title="How is your job search going?">
        <p>Your answers are used, anonymised, to improve ProtoTalent's readiness model.</p>
      </PageHeader>
      <Card>
        <OutcomeForm diagnosisId={id} day={day} initial={existing ?? undefined} />
      </Card>
    </div>
  );
}
