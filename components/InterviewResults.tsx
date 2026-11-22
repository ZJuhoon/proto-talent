import type { InterviewTurn } from "@prisma/client";
import { Card } from "./ui";
import { parseScores, parseSummary } from "@/lib/views";
import { questionScore, sessionScore } from "@/lib/interview/engine";

const DIMS = ["relevance", "depth", "structure", "accuracy"] as const;

export function InterviewResults({ turns, summaryJson, compact = false }: { turns: InterviewTurn[]; summaryJson: string | null; compact?: boolean }) {
  const summary = parseSummary(summaryJson);
  const scored = turns.flatMap((t) => {
    const s = parseScores(t.scoresJson);
    return s ? [{ turn: t, scores: s }] : [];
  });
  const overall = sessionScore(scored.map((x) => x.scores));
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Interview score</h2>
          <p className="text-3xl font-bold tabular-nums">{overall?.toFixed(1) ?? "–"}<span className="text-base font-normal text-slate-500"> / 5</span></p>
        </div>
        {summary && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-700">Strengths</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{summary.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-red-700">Main issues</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{summary.main_issues.map((s) => <li key={s}>{s}</li>)}</ul>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold uppercase text-slate-500">Improved sample answer for Q{summary.improved_sample_answer.question_index + 1}</p>
              <p className="mt-1 rounded-lg bg-slate-50 p-3 text-sm">{summary.improved_sample_answer.answer}</p>
            </div>
          </div>
        )}
      </Card>
      {scored.map(({ turn, scores }) => (
        <Card key={turn.id}>
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium"><span className="text-slate-400">Q{turn.index + 1}.</span> {turn.question}</p>
            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-sm font-semibold tabular-nums">{questionScore(scores).toFixed(1)}</span>
          </div>
          {!compact && turn.answer && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{turn.answer}</p>}
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {DIMS.map((d) => (
              <div key={d}>
                <dt className="font-medium capitalize">{d}: {scores[d].score}/5</dt>
                <dd className="text-slate-600">{scores[d].justification}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  );
}
