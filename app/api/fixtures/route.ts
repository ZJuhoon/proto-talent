import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";

// Demo helper: lists sample resumes and returns sample JDs. Disabled in production.
export async function GET(req: Request) {
  if (process.env.NODE_ENV === "production") return jsonError("Not available.", 404);
  const jd = new URL(req.url).searchParams.get("jd");
  const root = path.join(process.cwd(), "fixtures");
  if (jd) {
    const text = await fs.readFile(path.join(root, "jds", `${path.basename(jd)}.txt`), "utf8").catch(() => null);
    return text ? NextResponse.json({ text }) : jsonError("Not found.", 404);
  }
  const resumes = (await fs.readdir(path.join(root, "resumes"))).filter((f) => f.endsWith(".txt")).sort();
  return NextResponse.json({ resumes });
}
