"use client";
import { useState } from "react";
import { Button } from "@/components/ui";

interface Values { applications: number; interviews: number; offers: number; employed: boolean }

export function OutcomeForm({ diagnosisId, day, initial }: { diagnosisId: string; day: 14 | 45; initial?: Values }) {
  const [v, setV] = useState<Values>(initial ?? { applications: 0, interviews: 0, offers: 0, employed: false });
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    const res = await fetch("/api/outcome", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ diagnosisId, checkpointDay: day, ...v }) });
    if (res.ok) setStatus("saved");
    else { setStatus("error"); setError((await res.json()).error); }
  }
  const num = (k: "applications" | "interviews" | "offers", label: string) => (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input type="number" min={0} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(0, Math.floor(Number(e.target.value))) })} className="mt-1 w-28 rounded-lg border border-slate-300 px-3 py-2.5" />
    </label>
  );
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {num("applications", "Applications sent")}
        {num("interviews", "Interviews")}
        {num("offers", "Offers")}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={v.employed} onChange={(e) => setV({ ...v, employed: e.target.checked })} className="h-4 w-4 accent-teal-700" />
        I have accepted a job
      </label>
      {status === "error" && <p className="text-sm text-red-600">{error}</p>}
      {status === "saved" && <p className="text-sm text-emerald-700">Saved. Thank you, this helps future students.</p>}
      <Button type="submit" disabled={status === "saving"}>Submit</Button>
    </form>
  );
}
