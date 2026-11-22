import { NextResponse } from "next/server";
import { currentUser, ownedDiagnosis } from "@/lib/auth/session";
import { jsonError, handleError } from "@/lib/http";
import { createPlan } from "@/lib/plan/service";

export const maxDuration = 120;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const d = await ownedDiagnosis(id, user);
  if (!d) return jsonError("Not found.", 404);
  try {
    await createPlan(id, d.userId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
