import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser, hasConsent } from "@/lib/auth/session";
import { CONSENT_VERSION } from "@/lib/privacy/consent";
import { jsonError } from "@/lib/http";
import { track } from "@/lib/events";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const body = await req.json().catch(() => ({}));
  if (body?.agree !== true) return jsonError("You need to tick the consent box to continue.");
  if (!(await hasConsent(user.id))) {
    await prisma.consentRecord.create({ data: { userId: user.id, version: CONSENT_VERSION } });
    await track(user.id, "consent_granted", { version: CONSENT_VERSION });
  }
  return NextResponse.json({ ok: true });
}
