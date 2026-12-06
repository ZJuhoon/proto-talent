import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/auth/session";
import { resolveProvider } from "@/lib/llm/client";

export const metadata: Metadata = {
  title: "ProtoTalent — Job Readiness",
  description: "AI job-readiness diagnosis and coaching for fresh graduates.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const mock = resolveProvider() === "mock";
  return (
    <html lang="en">
      <body>
        {mock && (
          <div className="no-print bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">
            Demo mode: AI steps use a deterministic mock (no API key set). Add <code>ANTHROPIC_API_KEY</code>, <code>DEEPSEEK_API_KEY</code> or <code>DASHSCOPE_API_KEY</code> (Qwen) to <code>.env</code> to use a real model.
          </div>
        )}
        <header className="no-print border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
            <Link href={user ? "/home" : "/"} className="flex items-center gap-2 font-bold tracking-tight">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-sm text-white">P</span>
              ProtoTalent
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              {user ? (
                <>
                  <Link href="/home" className="rounded-md px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">Home</Link>
                  {user.role === "admin" && <Link href="/admin" className="rounded-md px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">Admin</Link>}
                  <Link href="/settings" className="rounded-md px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">Settings</Link>
                  <form action="/api/auth/logout" method="post">
                    <button className="rounded-md px-2.5 py-1.5 text-slate-500 hover:bg-slate-100">Log out</button>
                  </form>
                </>
              ) : (
                <Link href="/login" className="rounded-md bg-brand px-3 py-1.5 font-medium text-white">Log in</Link>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">{children}</main>
      </body>
    </html>
  );
}
