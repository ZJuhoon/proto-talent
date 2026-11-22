"use client";
import { useState } from "react";
import { Button } from "@/components/ui";

export function DeleteAccount() {
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function del() {
    setLoading(true);
    const res = await fetch("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm }) });
    setLoading(false);
    if (!res.ok) return setError((await res.json()).error);
    window.location.href = "/";
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">This permanently deletes your account, uploaded resume files, diagnoses, plans, interviews, feedback and outcomes. It cannot be undone.</p>
      <input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Type DELETE to confirm" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 sm:w-64" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div><Button variant="danger" disabled={confirm !== "DELETE" || loading} onClick={del}>{loading ? "Deleting…" : "Delete my account and data"}</Button></div>
    </div>
  );
}
