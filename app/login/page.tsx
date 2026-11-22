import { redirect } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { currentUser } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/home");
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <PageHeader eyebrow="Welcome" title="Log in or join the pilot" />
      <Card>
        <LoginForm expired={error === "expired"} />
      </Card>
      {process.env.NODE_ENV !== "production" && (
        <p className="mt-4 text-center text-xs text-slate-500">Demo: invite code <code>PILOT2026</code> · admin login <code>admin@prototalent.local</code></p>
      )}
    </div>
  );
}
