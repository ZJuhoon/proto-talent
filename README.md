# ProtoTalent: Job-Readiness MVP (demo)

Built from [`SKILL.md`](SKILL.md). A student uploads a resume, picks a role and pastes a JD. The app then produces a skill-gap diagnosis and readiness score, a 2–4 week plan, a mock interview and a report.

## Run locally

Requires Node 20+.

```bash
npm install
cp .env.example .env      # skip if .env already exists
npm run setup             # creates the SQLite DB and seeds an invite code + admin
npm run dev               # http://localhost:3000
```

- **Student:** go to *Log in*, enter any email and invite code `PILOT2026`. In dev, the magic link appears on the page (and in the server console).
- **Admin:** log in with `admin@prototalent.local` (no invite code needed). You land on `/admin`.
- On the upload step, "or use a sample" and "Fill sample JD" load the synthetic fixtures. Real PDF/DOCX uploads work too.

### Mock vs. real AI
With no `ANTHROPIC_API_KEY` in `.env`, every AI step uses a **deterministic mock** (keyword heuristics) and a yellow banner says so. To use Claude, set `ANTHROPIC_API_KEY` and restart. Models come from `LLM_MODEL_MAIN` / `LLM_MODEL_LIGHT`.

## Other commands

| Command | What it does |
|---|---|
| `npm test` | Vitest unit + offline acceptance tests (5 fixtures × 3 roles) |
| `npm run test:e2e` | Playwright full-flow test, desktop + mobile (needs Playwright browsers) |
| `npm run typecheck` | TypeScript strict check |
| `npm run jobs:followups` | Day-14/45 outcome follow-up emails (printed to the console) |
| `npm run jobs:retention` | Deletes student data older than 12 months |
| `npm run db:reset` | Wipes and reseeds the local DB |

## Where things are
- `lib/scoring/readiness.ts`: readiness score and gap priority (pure functions, §7)
- `lib/llm/`: client wrapper (validation, retry, cost logging), one prompt + zod schema per task, mock provider
- `lib/diagnosis/`: pipeline, verbatim-quote enforcement, resume-rewrite fabrication check
- `lib/interview/engine.ts`: interview state machine (follow-up rules, scoring means)
- `lib/privacy/`: contact redaction, AES-GCM resume encryption, consent text, hard delete
- `lib/skills/taxonomy/*.json`, `lib/skills/resources.json`, `fixtures/`: **placeholders** for the founder to replace (§14)
- `docs/backlog.md`: open questions and deferred items · `docs/progress.md`: status
