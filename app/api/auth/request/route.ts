import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { track } from "@/lib/events";

const Body = z.object({ email: z.string().email().max(200), inviteCode: z.string().max(64).optional() });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Please enter a valid email.");
  const email = parsed.data.email.toLowerCase().trim();
  const code = parsed.data.inviteCode?.trim().toUpperCase();

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // New sign-ups need a valid invite code; returning users log in with email only.
    const invite = code ? await prisma.inviteCode.findUnique({ where: { code } }) : null;
    if (!invite || invite.uses >= invite.maxUses) return jsonError("That invite code is not valid.");
    user = await prisma.$transaction(async (tx) => {
      await tx.inviteCode.update({ where: { code: invite.code }, data: { uses: { increment: 1 } } });
      return tx.user.create({ data: { email, inviteCode: invite.code } });
    });
    await track(user.id, "signup", { inviteCode: invite.code });
  }

  const token = crypto.randomBytes(24).toString("base64url");
  await prisma.loginToken.create({ data: { token, userId: user.id, expiresAt: new Date(Date.now() + 15 * 60 * 1000) } });
  const link = `${process.env.APP_URL ?? "http://localhost:3000"}/api/auth/verify?token=${token}`;

  // No email provider in the demo: print the magic link and return it outside production.
  console.log(`\n[magic-link] ${email}: ${link}\n`);
  return NextResponse.json({ ok: true, devLink: process.env.NODE_ENV === "production" ? undefined : link });
}
