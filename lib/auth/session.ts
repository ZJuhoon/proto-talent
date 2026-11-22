import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { CONSENT_VERSION } from "@/lib/privacy/consent";

export const SESSION_COOKIE = "pt_session";
const MAX_AGE_S = 60 * 60 * 24 * 30;

function sign(value: string): string {
  return crypto.createHmac("sha256", process.env.APP_SECRET ?? "").update(`session:${value}`).digest("base64url");
}

export function encodeSession(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

export function decodeSession(raw: string | undefined): string | null {
  if (!raw) return null;
  const [userId, sig] = raw.split(".");
  if (!userId || !sig) return null;
  const expected = sign(userId);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return userId;
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE_S,
};

export async function currentUser() {
  const userId = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  return prisma.user.findUnique({ where: { id: userId } });
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/home");
  return user;
}

export async function hasConsent(userId: string): Promise<boolean> {
  const c = await prisma.consentRecord.findFirst({ where: { userId, version: CONSENT_VERSION, withdrawnAt: null } });
  return Boolean(c);
}

/** Loads a diagnosis only if it belongs to the user (admins can see all). */
export async function ownedDiagnosis(diagnosisId: string, user: { id: string; role: string }) {
  const d = await prisma.diagnosis.findUnique({ where: { id: diagnosisId }, include: { targetJob: true, resume: true } });
  if (!d || (d.userId !== user.id && user.role !== "admin")) return null;
  return d;
}
