"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export function ConsentForm({ points, version }: { points: string[]; version: string }) {
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    const res = await fetch("/api/consent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ agree }) });
    setLoading(false);
    if (!res.ok) return setError((await res.json()).error);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2 text-sm text-slate-700">
        {points.map((p) => (
          <li key={p} className="flex gap-2"><span className="text-brand">•</span><span>{p}</span></li>
        ))}
      </ul>
      <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-teal-700" data-testid="consent-checkbox" />
        <span>I have read the above and consent to ProtoTalent collecting and using my data for these purposes (PDPA). <span className="text-slate-500">Consent version {version}.</span></span>
      </label>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button onClick={submit} disabled={!agree || loading}>{loading ? "Saving…" : "I agree, continue"}</Button>
    </div>
  );
}
