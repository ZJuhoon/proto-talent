import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { Card, PageHeader } from "@/components/ui";
import { RETENTION_MONTHS } from "@/lib/privacy/consent";
import { DeleteAccount } from "./DeleteAccount";

export default async function Settings() {
  const user = await requireUser();
  const consent = await prisma.consentRecord.findFirst({ where: { userId: user.id }, orderBy: { grantedAt: "desc" } });
  const deleteOn = new Date(user.createdAt);
  deleteOn.setMonth(deleteOn.getMonth() + RETENTION_MONTHS);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeader title="Settings" />
      <Card>
        <h2 className="font-semibold">Your data</h2>
        <dl className="mt-3 grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-slate-500">Email</dt><dd>{user.email}</dd>
          <dt className="text-slate-500">Consent</dt><dd>{consent ? `Version ${consent.version}, given ${consent.grantedAt.toLocaleDateString("en-SG")}` : "Not given"}</dd>
          <dt className="text-slate-500">Auto-deletion</dt><dd>{deleteOn.toLocaleDateString("en-SG")} ({RETENTION_MONTHS}-month retention)</dd>
        </dl>
      </Card>
      <Card className="border-red-200">
        <h2 className="font-semibold text-red-700">Delete account</h2>
        <div className="mt-3"><DeleteAccount /></div>
      </Card>
    </div>
  );
}
