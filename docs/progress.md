# Progress

## 2026-10-21: Demo build (milestones 1–3, local)
**Done**
- Next.js App Router + TypeScript strict + Tailwind; Prisma on SQLite.
- Invite code + magic-link login (link shown in dev); PDPA consent screen stored with a version and timestamp.
- Resume upload (PDF/DOCX ≤5 MB) → text → contact redaction → encrypted storage; JD ≥200 chars; weekly hours.
- LLM layer: one prompt file + one zod schema per task, `PROMPT_VERSION`s, retry-once on validation failure, token/latency/cost logging to `Event`. A deterministic mock provider is used when no API key is set.
- Diagnosis: evidence judged by the LLM, verbatim quote enforcement, readiness and gaps computed in code (`lib/scoring/readiness.ts`).
- Plan (2–4 weeks, portfolio project, no invented links), 6-question mock interview with follow-ups and rubric scoring, resume rewrite with an automated fabrication check, report page with PDF export, outcome form, admin dashboard + anonymised CSV, account deletion, follow-up and retention jobs.
- Vitest unit tests; Playwright E2E for the full flow (desktop + mobile).

**Known issues**
- The skills taxonomy, resources and fixtures are placeholders (SKILL.md §14).
- Not yet validated against the real Anthropic API (no key in the dev environment).

**Next**
- Founder inputs; run the acceptance suite against the real API; deployment (Vercel + managed Postgres in Singapore).
