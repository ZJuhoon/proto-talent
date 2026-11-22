import { NextResponse } from "next/server";
import { currentUser, SESSION_COOKIE } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";
import { hardDeleteUser } from "@/lib/privacy/deletion";
import { track } from "@/lib/events";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const body = await req.json().catch(() => ({}));
  if (body?.confirm !== "DELETE") return jsonError('Type DELETE to confirm.');
  if (user.role === "admin") return jsonError("Admin accounts cannot be self-deleted in the demo.");
  await hardDeleteUser(user.id);
  await track(null, "account_deleted", {});
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
