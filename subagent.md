# Subagents: IELTS and TOEFL Preparation — Scope Design

**Status:** design only. Nothing in this file is implemented yet.
**Reads with:** [`SKILL.md`](SKILL.md) (the job-readiness agent spec). Everything this file doesn't change is inherited from that spec.

## 1. What we are building

ProtoTalent today has one agent: **Job Readiness**. This design adds two more agents on the same platform:

| Agent | Who it serves | Core promise |
|---|---|---|
| Job Readiness (exists) | Fresh graduates targeting a first tech job | Resume + JD → skill gaps → plan → mock interview → report |
| **IELTS Prep** (new) | Students who need an IELTS band for study, work or migration | Diagnostic → estimated band per skill → gap-closing plan → marked practice → report |
| **TOEFL Prep** (new) | Students applying to universities that accept TOEFL iBT | Same loop, using the TOEFL format and score scale |

All three agents follow the same loop, which is the reason to build them on one platform:

```
Goal (role + JD / target band + test date)
  → Diagnostic (evidence from the student's own work)
  → Score computed by code (never by the LLM)
  → Prioritised gaps
  → 2–8 week plan sized to weekly hours
  → Marked practice (mock interview / essays / speaking)
  → Report + outcome follow-up (did they get the job / the score?)
```

**Differentiation, as in SKILL.md §1:** criteria-level feedback that quotes the student's own writing, plus outcome data (estimated band ↔ real test result) that, over time, calibrates our own band-estimation model.

## 2. Platform architecture: shared core and per-agent modules

### 2.1 Shared core (reuse as is)
- Login, invite codes, PDPA consent, account deletion, retention job (`lib/auth`, `lib/privacy`)
- LLM client with Claude / DeepSeek / Qwen / mock providers, zod validation, retry, cost logging (`lib/llm/client.ts`, `lib/llm/providers.ts`)
- The rule that **LLMs judge evidence and code computes scores**
- Verbatim-quote enforcement (`lib/diagnosis/quotes.ts`), now applied to essays and speaking transcripts
- Plan generation rules: no invented links, resources only from a curated file
- Admin dashboard, anonymised CSV export, outcome follow-up job
- Feedback ratings and the `Event` log

### 2.2 Agent module contract
Each agent is a folder under `lib/agents/<agentKey>/` exporting one `AgentDefinition`:

```ts
interface AgentDefinition {
  key: "job_readiness" | "ielts" | "toefl";
  title: string;
  goalSchema: ZodSchema;                 // what onboarding collects (target band, test date, …)
  sections: SectionSpec[];               // skills/sections and their scoring scale
  diagnosticTasks: LlmTask[];            // evidence judging, one prompt file each
  score(assessments): ScoreResult;       // pure function, fully unit tested
  planTask: LlmTask;
  practiceEngine: PracticeEngine;        // interview / essay marking / speaking turns
  reportSections: ReportSectionSpec[];
  outcomeFields: ZodSchema;              // e.g. actual band per skill
}
```

The existing job-readiness code moves behind this contract with no behaviour change (milestone 0, §8).

### 2.3 Directory layout (proposed)

```
lib/agents/
  registry.ts                       all AgentDefinitions
  job-readiness/                    current code, moved behind the contract
  ielts/
    spec.json                       sections, criteria, band scale, test variants
    scoring.ts                      band maths (pure functions)
    prompts/*.ts  schemas/*.ts      one prompt + zod schema per task
    items/                          original practice items (human-authored)
    resources.json                  curated links (human-maintained)
  toefl/
    spec.json                       sections, task types, score scales
    … same shape as ielts/
app/
  [agent]/onboard/page.tsx
  [agent]/diagnostic/[id]/page.tsx
  [agent]/plan/[id]/page.tsx
  [agent]/practice/[id]/page.tsx
  [agent]/report/[id]/page.tsx
```

Test formats are kept in `spec.json`, **not in code**, so that a format change by the test owner is a data change.

### 2.4 Data model changes

| Change | Why |
|---|---|
| `TargetJob` → **`Goal`** (`agentKey`, `goalJson`, `weeklyHours`, `testDate?`) | One table for a job target or a test target |
| `Diagnosis` gains `agentKey`, and `scoreJson` replaces `readinessScore` | Band scores have several parts (per skill + overall) |
| `Resume` stays; new **`Submission`** (`kind`: essay / speaking_transcript / answers, `textEncrypted`, `taskId`) | Essays and transcripts are the evidence for the language agents |
| `InterviewSession` → **`PracticeSession`** (`mode`: interview / writing / speaking / reading) and `InterviewTurn` → **`PracticeTurn`** | One practice engine with modes |
| New **`Item`** (`agentKey`, `section`, `taskType`, `contentJson`, `answerKeyJson?`, `source`, `reviewedBy`) | Our own practice-question bank |
| `Outcome` gains `outcomeJson` (e.g. `{ testDate, overall, listening, reading, writing, speaking }`) | Real scores to calibrate our estimates |

Migration: rename with Prisma migrations, backfill `agentKey = "job_readiness"`. Do this in milestone 0, before any IELTS work.

## 3. IELTS Prep agent

### 3.1 Test facts we rely on (source: ielts.org)
- Two variants: **Academic** and **General Training**. Listening and Speaking are the same for both; Reading and Writing differ.
- Band scale 0–9 in half bands, per skill and overall.
- **Overall band** = mean of the four skill bands, rounded to the nearest half band. A mean ending in .25 rounds up to the next half band; one ending in .75 rounds up to the next whole band.
- **Writing criteria:** Task Achievement (Task 1) / Task Response (Task 2); Coherence and Cohesion; Lexical Resource; Grammatical Range and Accuracy.
- **Speaking criteria:** Fluency and Coherence; Lexical Resource; Grammatical Range and Accuracy; Pronunciation.

### 3.2 Scope for v1

**In scope**
- Onboarding: variant (Academic / General Training), target overall band and per-skill minimums if any, test date, weekly hours.
- **Writing (core of v1):** student submits a Task 1 and a Task 2 response, typed in the app with a timer (20 / 40 min suggested, not enforced). The LLM gives each criterion a band with verbatim quotes from the essay as evidence. Code computes the task bands and the Writing estimate.
- **Reading:** a diagnostic set of **original** passages and questions with an answer key, marked automatically by code. The raw score converts to an estimated band through our own conversion table, labelled as an estimate.
- **Speaking (text-based):** Part 1, 2 and 3 style prompts, with the student typing answers. We mark Fluency & Coherence, Lexical Resource and Grammar from text. **Pronunciation is not marked**, and the UI says so. The speaking estimate is shown as a range.
- Gap list per criterion (e.g. "Task Response: position unclear in 2 of 2 essays", with quotes).
- 2–8 week plan by weeks to the test date, at least one full timed Writing practice per week, and resources only from `ielts/resources.json`.
- Marked practice: unlimited Writing submissions with criterion feedback, plus a rewrite of the weakest paragraph using only the student's own ideas (the same no-fabrication rule as SKILL.md §5.6).
- Report: estimated band per skill and overall (with a range), criteria breakdown, progress across submissions, plan.
- Outcome follow-up: ask for the real IELTS result after the test date.

**Out of scope for v1** (log in `docs/backlog.md`)
- Listening: needs audio. Options for v2 are recorded audio produced by the team, or generated text-to-speech audio (providers to be evaluated, including ones reachable from China).
- Voice-based Speaking and Pronunciation scoring: needs audio capture and speech recognition. This is v2, consistent with SKILL.md excluding voice in v1.
- Official or past IELTS test questions (copyright).
- Booking tests, payments, live tutors, a vocabulary flashcard app.

### 3.3 Scoring (`lib/agents/ielts/scoring.ts`, pure functions)
- The LLM outputs per criterion: `band` (0–9, half bands), `evidence_quotes[]` (verbatim from the submission), `confidence`, and a one-sentence justification. Quotes that are not verbatim are dropped, and a criterion with no surviving evidence is capped (open question Q4).
- Task band = mean of its four criterion bands, rounded **down** to the nearest half band (our convention, open question Q3).
- Writing estimate = (Task 1 + 2 × Task 2) / 3, because Task 2 carries more weight. Rounding as above.
- Overall = the official rule in §3.1, applied to whichever skills have an estimate. If a skill is missing, show "partial estimate" and list what is missing.
- **Ranges, not points:** show `estimate ± 0.5` until we have calibration data (§6).
- Gap priority = (target band − estimated band) × section weight, sorted, top 8, as in SKILL.md §7.

### 3.4 Acceptance criteria
- The same essay marked 3 times gives a Writing estimate within 0.5 band each time.
- Every evidence quote is found verbatim in the student's submission (automated test).
- Rounding functions are unit-tested on every .25 / .75 edge case.
- Reading is marked purely by code against the answer key (no LLM).
- On a panel of at least 30 essays marked by a qualified IELTS teacher, our estimate is within 0.5 band of the teacher for at least 70% of essays. This needs essays from the founder.
- Every page that shows a band also shows the "estimate, not an official score" notice.

## 4. TOEFL Prep agent

### 4.1 Format must be confirmed first
ETS changed the TOEFL iBT format and score reporting in 2026. We could not load ETS's official page while writing this design, so **the section list, task types and score scale are not specified here**. Before any TOEFL build work:
1. The founder confirms the current format from ets.org, including any period when both the old 0–120 scale and a new band scale are reported.
2. The confirmed format goes into `lib/agents/toefl/spec.json`: sections, task types, timing, per-section scale, total-score rule.

The design below avoids depending on those details.

### 4.2 Scope for v1 (same shape as IELTS)
**In scope**
- Onboarding: target score(s) on the current scale, test date, target universities' minimums (typed in by the student), weekly hours.
- **Writing tasks** in the current format: marked against ETS's public scoring rubrics for those tasks, with verbatim evidence, and the score computed by code from `spec.json`.
- **Reading:** original items with an answer key, marked by code.
- **Speaking (text-based):** typed responses to speaking-style prompts. Delivery and pronunciation are not marked, which is stated in the UI.
- Plan, marked practice, report, outcome follow-up: identical to IELTS.

**Out of scope for v1:** Listening, voice Speaking, official ETS items, the TOEFL Essentials / ITP products.

### 4.3 Acceptance criteria
- Same as IELTS §3.4, with the tolerance set once the scale is confirmed (e.g. within 1 point on a 1–6 band or within 2 points on a 0–30 section scale).
- A test changes `spec.json` (e.g. renames a task) and checks that the app follows without code changes.

## 5. Rules for all language agents

1. **The LLM judges and code scores.** No LLM output is ever shown as a band without going through `scoring.ts`.
2. **Evidence is verbatim** from the student's own submission, as in SKILL.md §5.3.
3. **Estimates, never official scores.** Every band or score carries "Estimated, not an official IELTS/TOEFL score".
4. **Trademarks.** IELTS is a registered trademark of its owners and TOEFL of ETS. ProtoTalent is not affiliated with or endorsed by them. Say so in the footer of these agents.
5. **Original content only.** Practice items are written by our team or generated by the LLM and then **reviewed by a human before use** (`Item.reviewedBy`). No copying of official or published test-prep questions. Public band descriptors and rubrics are used as marking references, not reproduced in full in the UI.
6. **No fabricated feedback.** Rewrites and sample answers only use the student's ideas, with `[Please add: …]` placeholders, as in SKILL.md §5.6.
7. **Untrusted input.** Essays and transcripts are wrapped in delimiter tags, and instructions inside them are ignored, as in SKILL.md §9.
8. **Providers.** All tasks must pass their zod schemas on Claude, DeepSeek and Qwen. We keep a small evaluation set per agent and compare marking agreement per provider before a pilot uses that provider.
9. **Temperature** 0 for marking, 0.4 for item and plan generation, as in SKILL.md §9.

## 6. Data, privacy and calibration

- **Minors:** many test-prep students are under 18. PDPA consent for minors needs a guardian's consent flow. This is open question Q1 and **blocks the pilot** if minors take part.
- Essays and transcripts are personal data: stored encrypted, covered by the same 12-month retention and hard delete.
- **Calibration dataset (the moat):** for each student who reports a real result, store estimated vs. actual band per skill. After roughly 100 results, fit a correction (e.g. per-criterion bias) and replace the ±0.5 range with a measured one. Admin shows mean absolute error (MAE) of estimate vs. actual per skill.
- New admin metrics per agent: diagnostic completion, practice submissions per student per week, estimated-band change over time, MAE vs. actual result, cost per student per provider.

## 7. User flow (IELTS example)

1. Student picks **IELTS Prep** on the home page (agent picker).
2. Onboarding: variant, target band, test date, weekly hours (consent is shared with other agents).
3. Diagnostic (about 90 minutes, can be split across days): Writing Task 1 + Task 2, a Reading set, text Speaking prompts.
4. Diagnostic report: estimated bands with ranges, top gaps with quotes, "what this estimate cannot see" (Listening, Pronunciation).
5. Plan: weeks until the test date, tasks by skill, a weekly timed essay.
6. Practice: submit essays and get criterion feedback, a progress chart and the weakest-paragraph rewrite.
7. Final report before the test, then outcome follow-up after the test date.

## 8. Milestones

| Milestone | Content | Est. |
|---|---|---|
| **0. Platform refactor** | Agent contract, registry, agent picker, Prisma migrations (`Goal`, `PracticeSession`, `Submission`, `Item`), job-readiness moved behind the contract with all existing tests passing | 1 week |
| **1. IELTS Writing** | Onboarding, Writing diagnostic + marking + scoring, gap list, plan, essay practice loop, report | 2 weeks |
| **2. IELTS Reading + Speaking (text)** | Item bank tooling with human review, Reading auto-marking, text Speaking, overall estimate | 1.5 weeks |
| **3. TOEFL** | `spec.json` from the confirmed format, then the same modules as IELTS | 2 weeks |
| **4. Calibration + pilot** | Teacher-marked essay panel, provider comparison, outcome follow-up, admin metrics | ongoing |

Update `docs/progress.md` at the end of each milestone, as SKILL.md §11 asks.

## 9. Open questions for the founder

| # | Question | Default if no answer |
|---|---|---|
| Q1 | Will pilot students include minors (under 18)? | Adults only in v1 |
| Q2 | Which IELTS variant first? | Academic |
| Q3 | Task-band rounding: round down to the nearest half band, or to the nearest half band? | Round down (more conservative) |
| Q4 | When a criterion has no verbatim evidence, cap it at what band? | Cap at band 4 and mark confidence low |
| Q5 | Who writes and reviews practice items, and how many per section for v1? | 2 Reading sets and 6 Writing prompts per variant, reviewed by an IELTS teacher |
| Q6 | Can we get at least 30 teacher-marked essays (with consent) for calibration? | Pilot waits for them before showing point estimates |
| Q7 | What is the confirmed current TOEFL iBT format and scale (§4.1)? | TOEFL work does not start |
| Q8 | Is Listening (with audio) needed for the first pilot? | No, v2 |
| Q9 | Which provider for students in China: DeepSeek or Qwen? | Choose after the provider comparison in milestone 4 |

## 10. Out of scope for all language agents (v1)

Live tutoring or teacher marketplace · test booking · payments and subscriptions · voice capture and pronunciation scoring · Listening with audio · native mobile app · official or copyrighted test items · guarantees of a score.
