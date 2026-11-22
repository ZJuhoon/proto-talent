import { PrismaClient } from "@prisma/client";
import { CONSENT_VERSION } from "../lib/privacy/consent";

const prisma = new PrismaClient();

async function main() {
  await prisma.inviteCode.upsert({ where: { code: "PILOT2026" }, update: {}, create: { code: "PILOT2026", maxUses: 50 } });
  const admin = await prisma.user.upsert({
    where: { email: "admin@prototalent.local" },
    update: { role: "admin" },
    create: { email: "admin@prototalent.local", role: "admin", inviteCode: "ADMIN" },
  });
  if (!(await prisma.consentRecord.findFirst({ where: { userId: admin.id } }))) {
    await prisma.consentRecord.create({ data: { userId: admin.id, version: CONSENT_VERSION } });
  }
  console.log("Seeded invite code PILOT2026 and admin@prototalent.local");
}

main().finally(() => prisma.$disconnect());
