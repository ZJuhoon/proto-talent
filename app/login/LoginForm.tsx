"use client";
import { useState } from "react";
import { Button } from "@/components/ui";

export function LoginForm({ expired }: { expired: boolean }) {
  const [email, setEmail] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [state, setState] = useState<{ status: "idle" | "loading" | "sent" | "error"; message?: string; link?: string }>({ status: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ status: "loading" });
    const res = await fetch("/api/auth/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, inviteCode }) });
    const data = await res.json();
    if (!res.ok) setState({ status: "error", message: data.error });
    else setState({ status: "sent", link: data.devLink });
  }

  if (state.status === "sent") {
    return (
      <div className="space-y-3">
        <p className="font-medium">Check your email for a login link.</p>
        {state.link && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
            <p className="text-amber-900">Dev mode: no email is sent. Use this link (also printed in the server console):</p>
            <a data-testid="magic-link" href={state.link} className="mt-2 inline-block break-all font-medium text-brand underline">Log in now →</a>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {expired && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">That link has expired or was already used. Request a new one.</p>}
      <label className="block">
        <span className="text-sm font-medium">Email</span>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="you@example.com" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Invite code</span>
        <span className="ml-1 text-xs text-slate-500">(first time only)</span>
        <input value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 uppercase" placeholder="PILOT2026" />
      </label>
      {state.status === "error" && <p className="text-sm text-red-600">{state.message}</p>}
      <Button type="submit" className="w-full" disabled={state.status === "loading"}>
        {state.status === "loading" ? "Sending…" : "Send magic link"}
      </Button>
    </form>
  );
}
