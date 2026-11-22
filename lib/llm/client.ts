import Anthropic from "@anthropic-ai/sdk";
import { prisma } from "@/lib/db";
import type { LlmTask, ModelTier } from "./task";

// Anthropic client wrapper: provider selection, retries, timeouts, zod validation, logging (SKILL.md §9).
//
// Note on temperature: the spec asks for 0 (diagnosis/scoring) and 0.4 (plans/questions), but the
// current default models (claude-sonnet-5-5, claude-haiku-5-5) reject non-default sampling params, so
// none are sent. Determinism comes from scoring in code. Logged in docs/backlog.md.

export type Provider = "anthropic" | "mock";

export class LlmError extends Error {
  constructor(
    message: string,
    readonly userMessage = "Our AI step failed. Please try again in a moment.",
  ) {
    super(message);
  }
}

// $ per 1M tokens (input, output).
const PRICES: Record<string, [number, number]> = {
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-opus-5-5": [4, 20],
};

export function resolveProvider(): Provider {
  const setting = (process.env.LLM_PROVIDER ?? "auto").toLowerCase();
  if (setting === "mock" || setting === "anthropic") return setting;
  return process.env.ANTHROPIC_API_KEY ? "anthropic" : "mock";
}

export function modelFor(tier: ModelTier): string {
  return tier === "main"
    ? process.env.LLM_MODEL_MAIN || "claude-sonnet-5-5"
    : process.env.LLM_MODEL_LIGHT || "claude-haiku-5-5";
}

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  const [inPrice, outPrice] = PRICES[model] ?? [0, 0];
  return (inputTokens * inPrice + outputTokens * outPrice) / 1_000_000;
}

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 2 });
  return client;
}

export interface LlmResult<O> {
  data: O;
  modelVersion: string;
  promptVersion: string;
}

export interface CallCtx {
  userId?: string | null;
  diagnosisId?: string;
}

export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1) throw new SyntaxError("No JSON object in response");
  return JSON.parse(body.slice(start, end + 1));
}

async function logCall(ctx: CallCtx, props: Record<string, unknown>) {
  try {
    await prisma.event.create({
      data: { userId: ctx.userId ?? null, name: "llm_call", propsJson: JSON.stringify({ ...props, diagnosisId: ctx.diagnosisId }) },
    });
  } catch (err) {
    console.error("[llm] failed to log event", err);
  }
}

export async function runTask<I, O>(task: LlmTask<I, O>, input: I, ctx: CallCtx = {}): Promise<LlmResult<O>> {
  const provider = resolveProvider();
  const model = modelFor(task.tier);
  const system = task.system;
  const user = task.buildUser(input);

  if (provider === "mock") {
    const started = Date.now();
    const parsed = task.schema.safeParse(task.mock(input));
    if (!parsed.success) throw new LlmError(`[mock:${task.name}] ${parsed.error.message}`);
    // Token counts are estimated (~4 chars/token) so the cost dashboard works offline.
    const inputTokens = Math.ceil((system.length + user.length) / 4);
    const outputTokens = Math.ceil(JSON.stringify(parsed.data).length / 4);
    await logCall(ctx, {
      task: task.name, provider, model, promptVersion: task.promptVersion, inputTokens, outputTokens,
      latencyMs: Date.now() - started, costUsd: costUsd(model, inputTokens, outputTokens), ok: true, estimated: true,
    });
    return { data: parsed.data, modelVersion: `mock/${model}`, promptVersion: task.promptVersion };
  }

  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: user }];
  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    const started = Date.now();
    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await anthropic().beta.messages.create({
        model,
        max_tokens: task.maxTokens,
        system,
        messages,
        // Retry on a substitute model if the requested one declines on policy grounds.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
    } catch (err) {
      await logCall(ctx, { task: task.name, provider, model, promptVersion: task.promptVersion, ok: false, attempt,
        latencyMs: Date.now() - started, error: err instanceof Anthropic.APIError ? `${err.status} ${err.name}` : String(err) });
      if (err instanceof Anthropic.AuthenticationError) {
        throw new LlmError("Anthropic authentication failed", "The AI service is not configured correctly (invalid API key).");
      }
      if (err instanceof Anthropic.RateLimitError) {
        throw new LlmError("Anthropic rate limit", "The AI service is busy right now. Please try again in a minute.");
      }
      throw new LlmError(`Anthropic call failed: ${String(err)}`);
    }

    const usage = response.usage;
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const base = {
      task: task.name, provider, model: response.model, promptVersion: task.promptVersion, attempt,
      inputTokens: usage.input_tokens, outputTokens: usage.output_tokens, latencyMs: Date.now() - started,
      costUsd: costUsd(model, usage.input_tokens, usage.output_tokens), stopReason: response.stop_reason,
    };

    if (response.stop_reason === "refusal") {
      await logCall(ctx, { ...base, ok: false, error: "refusal" });
      throw new LlmError(`[${task.name}] model refused`, "We couldn't process this content. Please check your input and try again.");
    }

    let candidate: unknown;
    try {
      candidate = extractJson(text);
      const parsed = task.schema.safeParse(candidate);
      if (parsed.success) {
        await logCall(ctx, { ...base, ok: true });
        return { data: parsed.data, modelVersion: response.model, promptVersion: task.promptVersion };
      }
      lastError = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (err) {
      lastError = `Invalid JSON: ${(err as Error).message}`;
    }
    await logCall(ctx, { ...base, ok: false, error: lastError.slice(0, 500) });

    // Retry once, telling the model exactly what failed validation.
    messages.push({ role: "assistant", content: text || "(empty)" });
    messages.push({
      role: "user",
      content: `Your previous response failed validation: ${lastError}\nReturn the corrected JSON object only.`,
    });
  }
  throw new LlmError(`[${task.name}] validation failed twice: ${lastError}`);
}
