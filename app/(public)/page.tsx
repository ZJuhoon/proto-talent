import { LinkButton, Card } from "@/components/ui";

const STEPS = [
  { title: "Diagnose", body: "Upload your resume and the job description you want. We map the JD to Singapore Skills Framework skills and check your resume for real evidence of each one." },
  { title: "Plan", body: "Get a 2–4 week plan sized to your available hours, including a portfolio project you can put on your resume." },
  { title: "Practise", body: "Take a 6-question mock interview with follow-ups and rubric-based scoring." },
  { title: "Report", body: "One page with your readiness score, gaps, plan, interview feedback and resume suggestions. Export it as a PDF." },
];

export default function Landing() {
  return (
    <div className="space-y-10">
      <section className="pt-4 text-center sm:pt-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand">Pilot · invite only</p>
        <h1 className="mx-auto mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-5xl">How ready are you for your first tech job?</h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-600">
          ProtoTalent compares your resume with a real job description, shows the skill gaps with evidence, and coaches you to close them.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <LinkButton href="/login">Start with an invite code</LinkButton>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {STEPS.map((s, i) => (
          <Card key={s.title}>
            <p className="text-sm font-semibold text-brand">Step {i + 1}</p>
            <h2 className="mt-1 text-lg font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{s.body}</p>
          </Card>
        ))}
      </div>
      <p className="text-center text-xs text-slate-500">Roles in this pilot: Data Analyst · Backend Engineer · Operations / Business Ops</p>
    </div>
  );
}
