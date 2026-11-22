# Backlog and open questions

## Open questions (simplest option implemented, per SKILL.md §13)
- **Temperature.** The spec asks for temperature 0 (diagnosis and scoring) and 0.4 (plans and questions). The configured default models (`claude-sonnet-5-5`, `claude-haiku-5-5`) reject non-default sampling parameters, so no temperature is sent. Diagnosis stays deterministic because scoring is done in code. To meet the "±3 points across 3 runs" criterion, verify it against the real API, and consider caching evidence per (resume, JD) hash if it fails.
- **Untraceable evidence.** If the LLM claims evidence but none of its quotes appear verbatim in the resume, the evidence level is set to 0. This is strict. Confirm with the founder.
- **Readiness when the JD maps to no taxonomy skills** = 0, and the requirements are shown as "unmapped". Alternative: block the diagnosis and ask for a different JD.
- **Login for returning users** needs only an email (magic link); the invite code is required only at sign-up.
- **Interview "evasive" detection** is a regex heuristic in code (deterministic, testable). An LLM classifier could be added later.
- **PDF export** uses the browser's print-to-PDF with print CSS, so no extra dependency is needed. Server-side PDF generation would need a new dependency, which must be justified.
- **The sample resume (`.txt`) shortcut** and `/api/fixtures` are dev-only and disabled in production.
- **Admin cost in mock mode** uses estimated tokens (~4 chars/token) at real model prices. These rows are flagged `estimated`.

## Not yet implemented (in scope, needs infra)
- Real email delivery for magic links and follow-ups. The outbox currently goes to the console and the `Event` table.
- Cron wiring for `npm run jobs:followups` and `npm run jobs:retention` (e.g. Vercel Cron).
- Object storage for uploaded files. Local `uploads/` is used now.
- Postgres migration (switch the datasource provider and run `prisma migrate`).

## Out of scope (logged, not implemented)
- Course/LMS, video, digital humans · voice interviews · payments · OPC incubation · employer side / job matching · native app.
