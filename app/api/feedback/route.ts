import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { jsonError } from "@/lib/http";

const Body = z.object({
  targetType: z.enum(["diagnosis", "plan", "interview"]),
  targetId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid feedback.");
  const existing = await prisma.feedback.findFirst({ where: { userId: user.id, targetType: parsed.data.targetType, targetId: parsed.data.targetId } });
  if (existing) await prisma.feedback.update({ where: { id: existing.id }, data: parsed.data });
  else await prisma.feedback.create({ data: { ...parsed.data, userId: user.id } });
  return NextResponse.json({ ok: true });
}
