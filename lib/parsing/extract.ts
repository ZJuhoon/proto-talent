import mammoth from "mammoth";
// Import the library entry directly: pdf-parse's index runs a debug harness on import.
import pdfParse from "pdf-parse/lib/pdf-parse.js";

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export type ResumeKind = "pdf" | "docx" | "txt";

export function detectKind(filename: string, mime: string): ResumeKind | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf") || mime === "application/pdf") return "pdf";
  if (lower.endsWith(".docx") || mime.includes("wordprocessingml")) return "docx";
  // .txt accepted for demo fixtures only.
  if (lower.endsWith(".txt") || mime === "text/plain") return "txt";
  return null;
}

export async function extractText(buffer: Buffer, kind: ResumeKind): Promise<string> {
  let text: string;
  if (kind === "pdf") text = (await pdfParse(buffer)).text;
  else if (kind === "docx") text = (await mammoth.extractRawText({ buffer })).value;
  else text = buffer.toString("utf8");
  return normaliseWhitespace(text);
}

export function normaliseWhitespace(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
