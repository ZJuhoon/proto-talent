// Deterministic keyword heuristics standing in for the LLM when no API key is configured.
// Good enough to demo the full flow; not a substitute for the real model's judgement.
import type { TaxonomySkill } from "@/lib/skills/taxonomy";

export type Section = "education" | "experience" | "projects" | "skills" | "certifications" | "other";

const HEADERS: [RegExp, Section][] = [
  [/^(education|academic)/i, "education"],
  [/^(experience|work experience|employment|internships?)/i, "experience"],
  [/^(projects?|activities|leadership|hackathons?)/i, "projects"],
  [/^(skills|technical skills|tools)/i, "skills"],
  [/^(certifications?|certificates?|courses)/i, "certifications"],
];

export interface ResumeLine {
  text: string;
  section: Section;
}

export function splitSections(resumeText: string): ResumeLine[] {
  let section: Section = "other";
  const out: ResumeLine[] = [];
  for (const raw of resumeText.split("\n")) {
    const text = raw.trim();
    if (!text) continue;
    const header = text.length < 40 ? HEADERS.find(([re]) => re.test(text)) : undefined;
    if (header) {
      section = header[1];
      continue;
    }
    // PDF extraction wraps long bullets: a line starting in lowercase continues the previous one.
    const prev = out[out.length - 1];
    if (prev && prev.section === section && /^[a-z]/.test(text) && !/[.!?:]$/.test(prev.text)) {
      prev.text = `${prev.text} ${text}`;
      continue;
    }
    out.push({ text, section });
  }
  return out;
}

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

export function hasKeyword(text: string, keyword: string): boolean {
  // Allow simple plurals ("a/b tests", "dashboards").
  return new RegExp(`(?<![a-z0-9])${escape(keyword.toLowerCase())}(?:e?s)?(?![a-z0-9])`, "i").test(text);
}

export function matchesSkill(text: string, skill: TaxonomySkill): boolean {
  return skill.keywords.some((k) => hasKeyword(text, k));
}

const ACTION = /^(built|implemented|deployed|designed|wrote|created|developed|led|organised|organized|analysed|analyzed|automated|cleaned|documented|coordinated|presented|solved|ran)\b/i;

export function evidenceFor(lines: ResumeLine[], skill: TaxonomySkill) {
  const hits = lines.filter((l) => matchesSkill(l.text, skill));
  if (hits.length === 0) return { level: 0, quotes: [] as string[], confidence: "high" as const };
  const lineScore = (l: ResumeLine) => {
    if (l.section === "skills" || l.section === "education" || l.section === "certifications") return 1;
    if (l.section === "other") return 1;
    const strong = ACTION.test(l.text.split("—").pop()!.trim()) || /\d/.test(l.text) || l.text.includes("—");
    return l.section === "experience" ? (strong ? 4 : 3) : strong ? 3 : 2;
  };
  const ranked = [...hits].sort((a, b) => lineScore(b) - lineScore(a));
  const best = lineScore(ranked[0]);
  const applied = hits.filter((l) => lineScore(l) >= 2).length;
  const level = Math.min(6, best + (applied >= 2 ? 1 : 0));
  const confidence = applied >= 2 ? "high" : applied === 1 ? "medium" : "low";
  return { level, quotes: ranked.slice(0, 2).map((l) => l.text), confidence } as const;
}

/** Cheap stable hash for deterministic picks. */
export function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}
