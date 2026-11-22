import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db";
import { UPLOAD_DIR } from "@/lib/parsing/storage";

/** Hard delete a user and everything they own, including uploaded files (SKILL.md §10). */
export async function hardDeleteUser(userId: string): Promise<void> {
  const resumes = await prisma.resume.findMany({ where: { userId }, select: { fileKey: true } });
  for (const r of resumes) {
    await fs.rm(path.join(UPLOAD_DIR, path.basename(r.fileKey)), { force: true });
  }
  // All child rows cascade from User.
  await prisma.user.delete({ where: { id: userId } });
}
