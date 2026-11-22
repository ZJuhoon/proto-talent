import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { encodeSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const record = await prisma.loginToken.findUnique({ where: { token }, include: { user: true } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return NextResponse.redirect(new URL("/login?error=expired", url));
  }
  await prisma.loginToken.update({ where: { token }, data: { usedAt: new Date() } });
  const res = NextResponse.redirect(new URL(record.user.role === "admin" ? "/admin" : "/home", url));
  res.cookies.set(SESSION_COOKIE, encodeSession(record.userId), sessionCookieOptions);
  return res;
}
