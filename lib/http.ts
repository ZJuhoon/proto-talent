import { NextResponse } from "next/server";
import { LlmError } from "@/lib/llm/client";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleError(err: unknown) {
  if (err instanceof LlmError) {
    console.error("[llm]", err.message);
    return jsonError(err.userMessage, 502);
  }
  console.error(err);
  return jsonError("Something went wrong. Please try again.", 500);
}
