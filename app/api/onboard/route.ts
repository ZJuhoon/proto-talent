import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentUser, hasConsent } from "@/lib/auth/session";
import { jsonError, handleError } from "@/lib/http";
import { detectKind, extractText, MAX_RESUME_BYTES } from "@/lib/parsing/extract";
import { storeUpload } from "@/lib/parsing/storage";
import { createDiagnosis } from "@/lib/diagnosis/service";
import { ROLE_KEYS, type RoleKey } from "@/lib/skills/taxonomy";

export const maxDuration = 300;

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return jsonError("Please log in.", 401);
  if (!(await hasConsent(user.id))) return jsonError("Consent is required before uploading data.", 403);

  const form = await req.formData();
  const roleKey = String(form.get("roleKey") ?? "");
  const jdText = String(form.get("jdText") ?? "").trim();
  const weeklyHours = Math.round(Number(form.get("weeklyHours") ?? 10));
  if (!ROLE_KEYS.includes(roleKey as RoleKey)) return jsonError("Please choose a target role.");
  if (jdText.length < 200) return jsonError("Please paste the full job description (at least 200 characters).");
  if (jdText.length > 20_000) return jsonError("The job description is too long (max 20,000 characters).");
  if (!(weeklyHours >= 1 && weeklyHours <= 60)) return jsonError("Weekly hours must be between 1 and 60.");

  let buffer: Buffer;
  let kind: ReturnType<typeof detectKind>;
  let ext: string;
  const fixture = String(form.get("fixture") ?? "");
  const file = form.get("resume");
  if (fixture && process.env.NODE_ENV !== "production") {
    // Demo shortcut: use a bundled sample resume instead of an upload.
    buffer = await fs.readFile(path.join(process.cwd(), "fixtures/resumes", path.basename(fixture)));
    kind = "txt";
    ext = ".txt";
  } else if (file instanceof File && file.size > 0) {
    if (file.size > MAX_RESUME_BYTES) return jsonError("Resume must be 5 MB or smaller.");
    kind = detectKind(file.name, file.type);
    if (!kind) return jsonError("Please upload a PDF or DOCX file.");
    buffer = Buffer.from(await file.arrayBuffer());
    ext = path.extname(file.name).toLowerCase() || `.${kind}`;
  } else {
    return jsonError("Please upload your resume.");
  }

  try {
    const text = await extractText(buffer, kind);
    if (text.length < 100) return jsonError("We couldn't read enough text from that file. Is it a scanned image? Try a text-based PDF or DOCX.");
    const fileKey = await storeUpload(buffer, ext);
    const diagnosisId = await createDiagnosis({ userId: user.id, fileKey, rawResumeText: text, roleKey, jdText, weeklyHours });
    return NextResponse.json({ diagnosisId });
  } catch (err) {
    return handleError(err);
  }
}
