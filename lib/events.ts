import { prisma } from "@/lib/db";

export async function track(userId: string | null, name: string, props: Record<string, unknown> = {}) {
  await prisma.event.create({ data: { userId, name, propsJson: JSON.stringify(props) } });
}
