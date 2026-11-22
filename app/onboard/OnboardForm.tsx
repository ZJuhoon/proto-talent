"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

interface RoleOption { roleKey: string; title: string }

export function OnboardForm({ roles, demo }: { roles: RoleOption[]; demo: boolean }) {
  const router = useRouter();
  const [roleKey, setRoleKey] = useState("");
  const [jdText, setJdText] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [file, setFile] = useState<File | null>(null);
  const [fixture, setFixture] = useState("");
  const [fixtures, setFixtures] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (demo) fetch("/api/fixtures").then((r) => r.json()).then((d) => setFixtures(d.resumes ?? []));
  }, [demo]);

  async function loadSampleJd() {
    if (!roleKey) return setError("Choose a role first to load its sample JD.");
    const res = await fetch(`/api/fixtures?jd=${roleKey}`);
    if (res.ok) setJdText((await res.json()).text);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!file && !fixture) return setError("Please upload your resume.");
    if (file && file.size > 5 * 1024 * 1024) return setError("Resume must be 5 MB or smaller.");
    if (jdText.trim().length < 200) return setError(`Please paste the full job description (${jdText.trim().length}/200 characters).`);
    const form = new FormData();
    if (file) form.set("resume", file);
    else form.set("fixture", fixture);
    form.set("roleKey", roleKey);
    form.set("jdText", jdText);
    form.set("weeklyHours", String(weeklyHours));
    setLoading(true);
    const res = await fetch("/api/onboard", { method: "POST", body: form });
    const data = await res.json().catch(() => ({ error: "Unexpected server response." }));
    if (!res.ok) {
      setLoading(false);
      return setError(data.error);
    }
    router.push(`/diagnosis/${data.diagnosisId}`);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="text-sm font-medium" htmlFor="resume">1. Resume (PDF or DOCX, max 5 MB)</label>
        <input id="resume" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(e) => { setFile(e.target.files?.[0] ?? null); setFixture(""); }}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5" />
        {demo && fixtures.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-slate-500">or use a sample:</span>
            <select data-testid="fixture-select" value={fixture} onChange={(e) => { setFixture(e.target.value); setFile(null); }} className="rounded-md border border-slate-300 px-2 py-1">
              <option value="">—</option>
              {fixtures.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
        )}
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="role">2. Target role</label>
        <select id="role" required value={roleKey} onChange={(e) => setRoleKey(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5">
          <option value="" disabled>Choose a role…</option>
          {roles.map((r) => <option key={r.roleKey} value={r.roleKey}>{r.title}</option>)}
        </select>
      </div>

      <div>
        <div className="flex items-end justify-between">
          <label className="text-sm font-medium" htmlFor="jd">3. Job description</label>
          {demo && <button type="button" onClick={loadSampleJd} className="text-xs text-brand underline">Fill sample JD</button>}
        </div>
        <textarea id="jd" required rows={9} value={jdText} onChange={(e) => setJdText(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Paste the full job posting (at least 200 characters)…" />
        <p className={`text-xs ${jdText.trim().length >= 200 ? "text-emerald-700" : "text-slate-500"}`}>{jdText.trim().length} / 200 characters minimum</p>
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="hours">4. Hours per week you can spend preparing</label>
        <input id="hours" type="number" min={1} max={60} value={weeklyHours} onChange={(e) => setWeeklyHours(Number(e.target.value))} className="mt-1 w-28 rounded-lg border border-slate-300 px-3 py-2.5" />
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
        {loading ? "Analysing your resume… (up to a minute)" : "Run my diagnosis"}
      </Button>
    </form>
  );
}
