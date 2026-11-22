import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";
import { abandon } from "@/lib/interview/service";

export async function POST(_req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const session = await prisma.interviewSession.findUnique({ where: { id: sessionId }, include: { diagnosis: true } });
  if (!session || session.diagnosis.userId !== user.id || session.status !== "in_progress") return jsonError("Not found.", 404);
  await abandon(sessionId, user.id);
  return NextResponse.json({ ok: true });
}
