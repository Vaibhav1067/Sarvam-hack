import { describe, expect, it, vi } from "vitest";
import type { EpisodeProgress } from "@/lib/contract";
import { isFinished, mergeProgress, runAdvance } from "@/lib/ui/advanceLoop";

function progress(part: Partial<EpisodeProgress> = {}): EpisodeProgress {
  return {
    id: "00000000-0000-4000-8000-000000000400", status: "voicing", done: 0, total: 6, failed: 0,
    readyLanguages: [], message: "Working", ...part,
  };
}

const noWait = () => Promise.resolve();

/** A server that finishes one part per request. */
function server(total: number) {
  let done = 0;
  let inFlight = 0;
  let most = 0;
  const advance = vi.fn<(retryFailed: boolean) => Promise<EpisodeProgress>>(async () => {
    most = Math.max(most, ++inFlight);
    await new Promise((resolve) => setTimeout(resolve, 1));
    inFlight -= 1;
    done = Math.min(total, done + 1);
    return progress({ done, total, status: done === total ? "ready" : "voicing" });
  });
  return { advance, most: () => most };
}

describe("making an episode", () => {
  it("asks until it is finished, never more than three at once", async () => {
    const { advance, most } = server(9);
    const seen: number[] = [];
    const result = await runAdvance({ advance, onProgress: (p) => seen.push(p.done), wait: noWait });
    expect(result).toMatchObject({ outcome: "finished", progress: { done: 9, status: "ready" } });
    expect(most()).toBe(3);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(advance.mock.calls.length).toBeLessThanOrEqual(12);
  });

  it("waits between answers that bring nothing new", async () => {
    const answers = [progress({ done: 1 }), progress({ done: 1 }), progress({ done: 6, status: "ready" })];
    const wait = vi.fn(noWait);
    await runAdvance({ advance: async () => answers.shift()!, onProgress: () => {}, wait, maxInFlight: 1 });
    expect(wait).toHaveBeenCalledTimes(1);
  });

  it("stops at the first error and reports it", async () => {
    const advance = vi.fn(async () => Promise.reject(new Error("no credits")));
    const result = await runAdvance({ advance, onProgress: () => {}, wait: noWait });
    expect(result).toMatchObject({ outcome: "error", error: new Error("no credits") });
    expect(advance).toHaveBeenCalledTimes(1);
  });

  it("asks to retry failed parts only on the first request", async () => {
    const { advance } = server(4);
    await runAdvance({ advance, onProgress: () => {}, wait: noWait, retryFailed: true });
    const [first, ...rest] = advance.mock.calls.map(([retry]) => retry);
    expect(first).toBe(true);
    expect(rest.length).toBeGreaterThan(0);
    expect(rest).not.toContain(true);
  });

  it("stops asking when the page goes away", async () => {
    const stop = new AbortController();
    const advance = vi.fn(async () => {
      stop.abort();
      return progress({ done: 1 });
    });
    const onProgress = vi.fn();
    const result = await runAdvance({ advance, onProgress, wait: noWait, signal: stop.signal });
    expect(result.outcome).toBe("stopped");
    expect(advance).toHaveBeenCalledOnce();
    expect(onProgress).not.toHaveBeenCalled();
  });
});

describe("reading progress", () => {
  it("is finished when every part is done or failed", () => {
    expect(isFinished(progress({ done: 5, failed: 1 }))).toBe(true);
    expect(isFinished(progress({ status: "failed" }))).toBe(true);
    expect(isFinished(progress({ status: "scripting", total: 0 }))).toBe(false);
  });

  it("ignores an older answer that arrives late", () => {
    const newer = progress({ done: 4, readyLanguages: ["ta-IN"] });
    const older = progress({ done: 3, readyLanguages: ["hi-IN"] });
    expect(mergeProgress(newer, older)).toMatchObject({ done: 4, readyLanguages: ["ta-IN", "hi-IN"] });
  });
});
