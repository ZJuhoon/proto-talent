import { ROLES } from "@/lib/skills/taxonomy";
import { hasKeyword } from "@/lib/llm/mock";

// Automated spot check for resume rewrites (SKILL.md §5.6, §12): no numbers, skills or
// company/proper names that are absent from the resume.

const PLACEHOLDER = /\[Please add:[^\]]*\]/gi;
const ALL_KEYWORDS = [...new Set(ROLES.flatMap((r) => r.skills.flatMap((s) => s.keywords)))];
const COMMON_CAPS = new Set(["I", "STAR", "KPI", "KPIs", "SOP", "SOPs", "API", "APIs", "REST"]);

export function rewriteViolations(resumeText: string, rewritten: string): string[] {
  const text = rewritten.replace(PLACEHOLDER, " ");
  const lowerResume = resumeText.toLowerCase();
  const violations: string[] = [];

  for (const n of text.match(/\d+(?:[.,]\d+)?%?/g) ?? []) {
    if (!resumeText.includes(n.replace(/%$/, ""))) violations.push(`number "${n}" not in resume`);
  }
  for (const kw of ALL_KEYWORDS) {
    if (hasKeyword(text, kw) && !hasKeyword(resumeText, kw)) violations.push(`skill "${kw}" not in resume`);
  }
  // Capitalised words that do not start a sentence are likely names of companies, schools or products.
  const words = text.split(/\s+/);
  words.forEach((w, i) => {
    const clean = w.replace(/^[^A-Za-z]+|[^A-Za-z0-9+#.]+$/g, "");
    if (!/^[A-Z]/.test(clean) || COMMON_CAPS.has(clean)) return;
    const prev = words[i - 1] ?? "";
    if (i === 0 || /[.!?:—–-]$/.test(prev) || prev === "—") return;
    if (!lowerResume.includes(clean.toLowerCase())) violations.push(`name "${clean}" not in resume`);
  });
  return violations;
}
