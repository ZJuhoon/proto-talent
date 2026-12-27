"use server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, hasConsent } from "@/lib/auth/session";
import { encrypt, decrypt } from "@/lib/privacy/crypto";
import { redactContacts } from "@/lib/privacy/redact";
import { JobCoachRequestSchema } from "@/lib/llm/schemas/jobCoach";

const schema = z.object({
  notes: z.string().max(500),
  messages: z.array(JobCoachRequestSchema.shape.history.removeDefault().element).max(200),
});
async function owner(id: string) {
  const user = await requireUser();
  if (!(await prisma.diagnosis.findFirst({ where: { id, userId: user.id } })) || !(await hasConsent(user.id)))
    throw Error("Permission denied");
  return { id: "coach:" + id, userId: user.id, name: "coach_memory" };
}
export async function loadChat(id: string) {
  const row = await prisma.event.findFirst({ where: await owner(id) });
  if (!row) return null;
  const { revision, data } = JSON.parse(row.propsJson);
  return { revision: String(revision), ...schema.parse(JSON.parse(decrypt(data))) };
}
export async function storeChat(id: string, previous: string | null, input: z.input<typeof schema> | null) {
  const where = await owner(id);
  const row = await prisma.event.findFirst({ where });
  if ((row ? JSON.parse(row.propsJson).revision : null) !== previous) throw Error("Stale conversation");
  if (!input) {
    if (row && !(await prisma.event.deleteMany({ where: { ...where, propsJson: row.propsJson } })).count)
      throw Error("Changed");
    return null;
  }
  const { notes, messages } = schema.parse(input);
  const revision = crypto.randomUUID();
  const data = encrypt(
    JSON.stringify({
      notes: redactContacts(notes).slice(0, 500),
      messages: messages.map((m) => ({ ...m, content: redactContacts(m.content).slice(0, 4000) })),
    }),
  );
  const propsJson = JSON.stringify({ revision, data });
  if (!row) await prisma.event.create({ data: { ...where, propsJson } });
  else if (
    !(await prisma.event.updateMany({ where: { ...where, propsJson: row.propsJson }, data: { propsJson } })).count
  )
    throw Error("Changed");
  return revision;
}
