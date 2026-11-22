"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, cn } from "./ui";

/** POSTs to an endpoint, then refreshes (or navigates). Shows friendly errors. */
export function ActionButton({ endpoint, label, pendingLabel, redirectTo, variant = "primary", className }: {
  endpoint: string; label: string; pendingLabel: string; redirectTo?: string; variant?: "primary" | "secondary" | "danger"; className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    setLoading(true);
    setError("");
    const res = await fetch(endpoint, { method: "POST" });
    if (!res.ok) {
      setLoading(false);
      return setError((await res.json().catch(() => ({}))).error ?? "Something went wrong.");
    }
    if (redirectTo) router.push(redirectTo);
    router.refresh();
    setLoading(false);
  }
  return (
    <div className={className}>
      <Button variant={variant} onClick={run} disabled={loading}>{loading ? pendingLabel : label}</Button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function FeedbackRating({ targetType, targetId, initial, prompt }: { targetType: string; targetId: string; initial?: number; prompt: string }) {
  const [rating, setRating] = useState(initial ?? 0);
  const [saved, setSaved] = useState(Boolean(initial));
  async function rate(n: number) {
    setRating(n);
    const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetType, targetId, rating: n }) });
    setSaved(res.ok);
  }
  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-sm">
      <span className="text-slate-600">{prompt}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => rate(n)} aria-label={`${n} of 5`}
            className={cn("h-8 w-8 rounded-md border text-sm font-medium", n <= rating ? "border-brand bg-brand text-white" : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50")}>
            {n}
          </button>
        ))}
      </div>
      {saved && <span className="text-xs text-emerald-700">Thanks!</span>}
    </div>
  );
}

export function PrintButton() {
  return <Button variant="secondary" className="no-print" onClick={() => window.print()}>Export PDF</Button>;
}
