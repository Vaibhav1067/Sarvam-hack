import "server-only";
import { SarvamAIClient, SarvamAIError } from "sarvamai";
import { SarvamError } from "./errors";

const TIMEOUT_SECONDS = 40;
const MAX_RETRIES = 2;
const MAX_WAIT_MS = 8_000;

type RequestOptions = { timeoutInSeconds: number; maxRetries: number };

/** How long to wait before trying again: about 0.6 s, then 1.8 s, or what Sarvam asks for. */
export function retryDelay(attempt: number, retryAfter?: string | null): number {
  const asked = Number(retryAfter);
  if (asked > 0) return Math.min(asked * 1_000, MAX_WAIT_MS);
  return 600 * 3 ** attempt + Math.random() * 200;
}

function toSarvamError(error: unknown): SarvamError {
  if (!(error instanceof SarvamAIError) || !error.statusCode) return new SarvamError("unavailable");
  const status = error.statusCode;
  const code = (error.body as { error?: { code?: string } } | undefined)?.error?.code;
  if (status === 401 || status === 403) return new SarvamError("auth", status, code);
  // A used-up seat budget arrives as a 429, but waiting does not clear it.
  if (status === 402 || code === "seat_budget_exhausted_error") return new SarvamError("no_credits", status, code);
  if (status === 429) return new SarvamError("rate_limited", status, code);
  if (status >= 500) return new SarvamError("unavailable", status, code);
  return new SarvamError("bad_request", status, code);
}

/**
 * Runs one Sarvam request. Retries only 429 and 5xx answers, because a request that timed
 * out may already have been paid for. The SDK's own retries are off, so they never add up.
 */
export async function callSarvam<T>(
  run: (client: SarvamAIClient, options: RequestOptions) => PromiseLike<T>,
  { sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms)) } = {},
): Promise<T> {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiSubscriptionKey) throw new SarvamError("auth");
  const client = new SarvamAIClient({ apiSubscriptionKey, baseUrl: process.env.SARVAM_BASE_URL || undefined });

  for (let attempt = 0; ; attempt++) {
    try {
      return await run(client, { timeoutInSeconds: TIMEOUT_SECONDS, maxRetries: 0 });
    } catch (cause) {
      const error = toSarvamError(cause);
      const canRetry = error.status !== undefined && (error.kind === "rate_limited" || error.kind === "unavailable");
      if (!canRetry || attempt >= MAX_RETRIES) throw error;
      await sleep(retryDelay(attempt, (cause as SarvamAIError).rawResponse?.headers.get("retry-after")));
    }
  }
}
