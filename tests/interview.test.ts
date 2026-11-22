import { describe, expect, it } from "vitest";
import { decide, followUpReason, questionScore, sessionScore, MAX_FOLLOW_UPS } from "@/lib/interview/engine";
import type { TurnScore } from "@/lib/llm/schemas/interview";

const long = "I first clarified the requirements with my teammate, then designed the schema, because the booking table needed a unique constraint on room and time. Finally I wrote tests to check double bookings were rejected and the API returned a clear error message to the user.";

describe("interview engine", () => {
  it("asks a follow-up for short answers", () => expect(decide(0, "I used SQL.")).toEqual({ kind: "follow_up", reason: "too_short" }));
  it("asks a follow-up for evasive answers", () => expect(followUpReason("I don't know, never done that")).toBe("evasive"));
  it("scores a complete answer", () => expect(decide(0, long)).toEqual({ kind: "score" }));
  it(`stops after ${MAX_FOLLOW_UPS} follow-ups`, () => expect(decide(MAX_FOLLOW_UPS, "no idea")).toEqual({ kind: "score" }));
  it("averages dimension and session scores", () => {
    const sc = (n: number): TurnScore => ({ relevance: { score: n, justification: "j" }, depth: { score: n, justification: "j" }, structure: { score: n, justification: "j" }, accuracy: { score: n, justification: "j" } });
    expect(questionScore(sc(4))).toBe(4);
    expect(sessionScore([sc(2), sc(4)])).toBe(3);
    expect(sessionScore([])).toBeNull();
  });
});
