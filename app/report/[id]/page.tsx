import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser, ownedDiagnosis } from "@/lib/auth/session";
import { Badge, Card, PageHeader, ScoreRing, Steps } from "@/components/ui";
import { PrintButton } from "@/components/client";
import { InterviewResults } from "@/components/InterviewResults";
import { getRole, skillName } from "@/lib/skills/taxonomy";
import { diagnosisView, parsePlan } from "@/lib/views";
import { track } from "@/lib/events";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const d = await ownedDiagnosis(id, user);
  if (!d) notFound();
  const { gaps, recommendations, jd, rewrite } = diagnosisView(d);
  const role = getRole(d.targetJob.roleKey);
  const plan = await prisma.plan.findFirst({ where: { diagnosisId: id }, orderBy: { createdAt: "desc" } });
  const interview = await prisma.interviewSession.findFirst({
    where: { diagnosisId: id, status: "completed" },
    orderBy: { createdAt: "desc" },
    include: { turns: { orderBy: { index: "asc" } } },
  });
  if (d.userId === user.id) await track(user.id, "report_viewed", { diagnosisId: id });

  return (
    <div className="space-y-5">
      <Steps current={4} diagnosisId={id} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader eyebrow={`Readiness report · ${role.title}`} title={jd.job_title || role.title}>
          <p className="text-sm">Generated {d.createdAt.toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" })}</p>
        </PageHeader>
        <PrintButton />
      </div>

      <Card className="flex flex-col items-center gap-6 sm:flex-row">
        <ScoreRing score={d.readinessScore} />
        <div className="flex-1">
          <h2 className="font-semibold">Top recommendations</h2>
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{recommendations.map((r) => <li key={r}>{r}</li>)}</ol>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Skill gaps</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {gaps.map((g) => (
            <li key={g.skillId} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{skillName(g.skillId)} <Badge tone={g.importance === "must" ? "red" : "slate"}>{g.importance}</Badge></span>
              <span className="tabular-nums text-slate-500">evidence {g.evidenceLevel} / {g.requiredLevel}</span>
            </li>
          ))}
          {gaps.length === 0 && <li className="py-2 text-emerald-700">No gaps found.</li>}
        </ul>
      </Card>

      <Card className="print-break">
        <h2 className="text-lg font-semibold">Gap-closing plan</h2>
        {plan ? (
          <ol className="mt-2 space-y-3 text-sm">
            {parsePlan(plan.planJson).weeks.map((w) => (
              <li key={w.week}>
                <p className="font-medium">Week {w.week}: {w.focus_skills.map(skillName).join(", ")}</p>
                <p className="text-slate-600">{w.goal}</p>
                {w.portfolio_project && <p className="mt-1 text-teal-800">Portfolio project: {w.portfolio_project.title}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-slate-500">Not generated yet. <Link className="text-brand underline no-print" href={`/plan/${id}`}>Create your plan</Link></p>
        )}
      </Card>

      <div className="print-break">
        {interview ? (
          <InterviewResults turns={interview.turns} summaryJson={interview.summaryJson} compact />
        ) : (
          <Card><h2 className="text-lg font-semibold">Mock interview</h2><p className="mt-2 text-sm text-slate-500">Not completed yet. <Link className="text-brand underline no-print" href={`/interview/${id}`}>Take the interview</Link></p></Card>
        )}
      </div>

      {rewrite && rewrite.suggestions.length > 0 && (
        <Card className="print-break">
          <h2 className="text-lg font-semibold">Resume suggestions</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {rewrite.suggestions.map((s) => (
              <li key={s.original}><p className="text-slate-500">Before: {s.original}</p><p className="font-medium">After: {s.rewritten}</p></li>
            ))}
          </ul>
        </Card>
      )}

      {d.userId === user.id && (
        <Card className="no-print">
          <h2 className="font-semibold">Help us improve</h2>
          <p className="mt-1 text-sm text-slate-600">We'll check in 14 and 45 days after your diagnosis. You can also report your job-search progress now.</p>
          <div className="mt-3 flex gap-3 text-sm">
            <Link className="text-brand underline" href={`/outcome/${id}?day=14`}>Report day-14 progress</Link>
            <Link className="text-brand underline" href={`/outcome/${id}?day=45`}>Report day-45 progress</Link>
          </div>
        </Card>
      )}
      <p className="text-xs text-slate-400">Model {d.modelVersion} · prompt {d.promptVersion}</p>
    </div>
  );
}
