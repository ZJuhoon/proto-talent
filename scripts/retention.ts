// Scheduled job (run daily): hard-delete student data older than the retention period (SKILL.md §10).
import { prisma } from "../lib/db";
import { hardDeleteUser } from "../lib/privacy/deletion";
import { RETENTION_MONTHS } from "../lib/privacy/consent";

async function main() {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - RETENTION_MONTHS);
  const expired = await prisma.user.findMany({ where: { role: "student", createdAt: { lt: cutoff } }, select: { id: true } });
  for (const u of expired) await hardDeleteUser(u.id);
  await prisma.event.create({ data: { name: "retention_job_run", propsJson: JSON.stringify({ deleted: expired.length, cutoff }) } });
  console.log(`Retention job done: deleted ${expired.length} user(s) created before ${cutoff.toISOString().slice(0, 10)}.`);
}

main().finally(() => prisma.$disconnect());
