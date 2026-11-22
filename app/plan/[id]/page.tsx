import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser, ownedDiagnosis } from "@/lib/auth/session";
import { Badge, Card, LinkButton, PageHeader, Steps } from "@/components/ui";
import { ActionButton } from "@/components/client";
import { getRole, resourcesFor, skillName } from "@/lib/skills/taxonomy";
import { parsePlan } from "@/lib/views";

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const d = await ownedDiagnosis(id, user);
  if (!d) notFound();
  const plan = await prisma.plan.findFirst({ where: { diagnosisId: id }, orderBy: { createdAt: "desc" } });
  const role = getRole(d.targetJob.roleKey);

  if (!plan) {
    return (
      <div>
        <Steps current={2} diagnosisId={id} />
        <PageHeader eyebrow={`Plan · ${role.title}`} title="Your gap-closing plan" />
        <Card>
          <p className="text-slate-600">We'll build a 2–4 week plan around your top gaps, sized to {d.targetJob.weeklyHours} hours a week, with at least one portfolio project.</p>
          <ActionButton className="mt-4" endpoint={`/api/diagnosis/${id}/plan`} label="Generate my plan" pendingLabel="Building your plan…" />
        </Card>
      </div>
    );
  }

  const data = parsePlan(plan.planJson);
  return (
    <div className="space-y-5">
      <Steps current={2} diagnosisId={id} />
      <PageHeader eyebrow={`Plan · ${role.title}`} title={`${plan.weeks}-week gap-closing plan`}>
        <p>About {d.targetJob.weeklyHours} hours a week. Links come only from our curated list. Otherwise, search the keywords given.</p>
      </PageHeader>
      {data.weeks.map((w) => {
        const hours = w.tasks.reduce((s, t) => s + t.hours, 0);
        const resources = w.focus_skills.flatMap(resourcesFor);
        return (
          <Card key={w.week}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Week {w.week}</h2>
              <span className="text-sm text-slate-500">{hours} h planned</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">{w.focus_skills.map((s) => <Badge key={s} tone="teal">{skillName(s)}</Badge>)}</div>
            <p className="mt-3 text-slate-700">{w.goal}</p>
            <ul className="mt-3 space-y-2">
              {w.tasks.map((t) => (
                <li key={t.title} className="flex gap-3 text-sm">
                  <span className="w-12 shrink-0 tabular-nums text-slate-500">{t.hours} h</span>
                  <div>
                    <p>{t.title}</p>
                    <p className="text-xs text-slate-500">Search: {t.keywords.join(" · ")}</p>
                  </div>
                </li>
              ))}
            </ul>
            {w.portfolio_project && (
              <div className="mt-4 rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm">
                <p className="text-xs font-semibold uppercase text-teal-800">Portfolio project</p>
                <p className="mt-1 font-semibold">{w.portfolio_project.title}</p>
                <p className="mt-1 text-slate-700">{w.portfolio_project.description}</p>
                <p className="mt-2 text-xs text-slate-600">Resume bullet once done: <em>{w.portfolio_project.resume_bullet_hint}</em></p>
              </div>
            )}
            {resources.length > 0 && (
              <div className="mt-3 text-sm">
                <p className="text-xs font-medium uppercase text-slate-500">Curated resources</p>
                <ul className="mt-1 space-y-0.5">{resources.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer" className="text-brand underline">{r.title}</a></li>)}</ul>
              </div>
            )}
          </Card>
        );
      })}
      <div className="flex justify-end"><LinkButton href={`/interview/${id}`}>Next: mock interview →</LinkButton></div>
    </div>
  );
}
