import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { jsonError, handleError } from "@/lib/http";
import { submitAnswer } from "@/lib/interview/service";

export const maxDuration = 120;

export async function POST(req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const session = await prisma.interviewSession.findUnique({ where: { id: sessionId }, include: { diagnosis: true } });
  if (!session || session.diagnosis.userId !== user.id) return jsonError("Not found.", 404);
  const body = await req.json().catch(() => ({}));
  const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
  if (!answer) return jsonError("Please type an answer.");
  if (answer.length > 5000) return jsonError("Answers are limited to 5,000 characters.");
  try {
    await submitAnswer(sessionId, user.id, answer);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
