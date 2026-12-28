/** Stands in for the network. Importing this file is enough to keep every test away from Sarvam and Supabase. */
import type { TestContext } from "node:test";

process.env.SARVAM_API_KEY = "test-key";
globalThis.fetch = async () => { throw new Error("A test tried to reach the network."); };

export type Asked = { url: string; method: string; headers: Headers; body: Record<string, unknown> };
type Answer = { status?: number; json: unknown };

/** Answers every request with what `answer` gives back, and returns the list of what was asked. */
export function network(t: TestContext, answer: (asked: Asked, count: number) => Answer): Asked[] {
  const all: Asked[] = [];
  t.mock.method(globalThis, "fetch", async (url: string | URL | Request, init?: RequestInit) => {
    const asked = { url: String(url), method: init?.method ?? "GET", headers: new Headers(init?.headers), body: typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {} };
    all.push(asked);
    const { status = 200, json } = answer(asked, all.length);
    return Response.json(json, { status });
  });
  // The code notes each refusal in the log. That would only hide a real failure here.
  t.mock.method(console, "warn", () => {});
  return all;
}

/** The pauses between two tries take no time. */
export function noWaiting(t: TestContext) {
  t.mock.method(globalThis, "setTimeout", (work: () => void) => setImmediate(work));
}
