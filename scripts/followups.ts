// Scheduled job (run daily): day-14 and day-45 outcome follow-up emails (SKILL.md §5.8).
// No email provider is configured in the demo, so emails go to an outbox: the console plus an Event row.
import { prisma } from "../lib/db";

const CHECKPOINTS = [14, 45] as const;
const DAY = 24 * 60 * 60 * 1000;

async function main() {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const diagnoses = await prisma.diagnosis.findMany({ include: { user: true, outcomes: true } });
  const sent = await prisma.event.findMany({ where: { name: "followup_email_sent" }, select: { propsJson: true } });
  const sentKeys = new Set(sent.map((e) => { const p = JSON.parse(e.propsJson); return `${p.diagnosisId}:${p.day}`; }));
  let count = 0;
  for (const d of diagnoses) {
    const age = (Date.now() - d.createdAt.getTime()) / DAY;
    for (const day of CHECKPOINTS) {
      if (age < day || d.outcomes.some((o) => o.checkpointDay === day) || sentKeys.has(`${d.id}:${day}`)) continue;
      const link = `${appUrl}/outcome/${d.id}?day=${day}`;
      console.log(`[outbox] to=${d.user.email} subject="Day ${day}: how is your job search going?" link=${link}`);
      await prisma.event.create({ data: { userId: d.userId, name: "followup_email_sent", propsJson: JSON.stringify({ diagnosisId: d.id, day }) } });
      count++;
    }
  }
  console.log(`Follow-up job done: ${count} email(s) queued.`);
}

main().finally(() => prisma.$disconnect());
