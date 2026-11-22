// Minimal shadcn-style primitives (kept local to avoid generating the full shadcn/ui set).
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:opacity-50 disabled:pointer-events-none";
const variants = {
  primary: "bg-brand text-brand-fg hover:bg-teal-800",
  secondary: "bg-white text-slate-900 border border-slate-300 hover:bg-slate-100",
  ghost: "text-slate-700 hover:bg-slate-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
};

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: keyof typeof variants }) {
  return <button className={cn(buttonBase, variants[variant], className)} {...props} />;
}

export function LinkButton({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: keyof typeof variants }) {
  return <Link className={cn(buttonBase, variants[variant], className)} {...props} />;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("card rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6", className)}>{children}</section>;
}

export function Badge({ tone = "slate", children }: { tone?: "slate" | "red" | "amber" | "green" | "teal"; children: ReactNode }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    red: "bg-red-50 text-red-700 ring-1 ring-red-200",
    amber: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    teal: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-wider text-brand">{eyebrow}</p>}
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {children && <div className="mt-2 text-slate-600">{children}</div>}
    </div>
  );
}

export function scoreTone(score: number): "red" | "amber" | "green" {
  return score >= 70 ? "green" : score >= 45 ? "amber" : "red";
}

export function ScoreRing({ score, size = 140, label = "Readiness" }: { score: number; size?: number; label?: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = { green: "#059669", amber: "#d97706", red: "#dc2626" }[scoreTone(score)];
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums">{score}</span>
        <span className="text-xs text-slate-500">{label}</span>
      </div>
    </div>
  );
}

export function Bar({ value, max, tone = "teal" }: { value: number; max: number; tone?: "teal" | "red" | "amber" }) {
  const colors = { teal: "bg-brand", red: "bg-red-500", amber: "bg-amber-500" };
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={cn("h-full rounded-full", colors[tone])} style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} />
    </div>
  );
}

export function Steps({ current, diagnosisId }: { current: 1 | 2 | 3 | 4; diagnosisId: string }) {
  const steps = [
    { n: 1, label: "Diagnosis", href: `/diagnosis/${diagnosisId}` },
    { n: 2, label: "Plan", href: `/plan/${diagnosisId}` },
    { n: 3, label: "Interview", href: `/interview/${diagnosisId}` },
    { n: 4, label: "Report", href: `/report/${diagnosisId}` },
  ];
  return (
    <nav className="no-print mb-6 grid grid-cols-4 gap-1.5 text-center text-xs sm:text-sm">
      {steps.map((s) => (
        <Link key={s.n} href={s.href} className={cn("rounded-lg border px-2 py-2 font-medium", s.n === current ? "border-brand bg-brand text-white" : s.n < current ? "border-teal-200 bg-teal-50 text-teal-800" : "border-slate-200 bg-white text-slate-500")}>
          <span className="hidden sm:inline">{s.n}. </span>{s.label}
        </Link>
      ))}
    </nav>
  );
}
