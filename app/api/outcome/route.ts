import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";
import { track } from "@/lib/events";

const Body = z.object({
  diagnosisId: z.string().min(1),
  checkpointDay: z.union([z.literal(14), z.literal(45)]),
  applications: z.number().int().min(0).max(1000),
  interviews: z.number().int().min(0).max(1000),
  offers: z.number().int().min(0).max(100),
  employed: z.boolean(),
});

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Please fill in every field with a whole number.");
  const d = await prisma.diagnosis.findUnique({ where: { id: parsed.data.diagnosisId } });
  if (!d || d.userId !== user.id) return jsonError("Not found.", 404);
  const existing = await prisma.outcome.findFirst({ where: { diagnosisId: d.id, checkpointDay: parsed.data.checkpointDay } });
  if (existing) await prisma.outcome.update({ where: { id: existing.id }, data: parsed.data });
  else await prisma.outcome.create({ data: { ...parsed.data, userId: user.id } });
  await track(user.id, "outcome_submitted", { diagnosisId: d.id, checkpointDay: parsed.data.checkpointDay });
  return NextResponse.json({ ok: true });
}
