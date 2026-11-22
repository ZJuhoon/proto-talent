import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

// Local disk for the demo; swap for object storage (Singapore region) in production.
export const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");

export async function storeUpload(buffer: Buffer, ext: string): Promise<string> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const fileKey = `${crypto.randomUUID()}${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, fileKey), buffer);
  return fileKey;
}
