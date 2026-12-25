/**
 * The server makes an episode one small piece per request. This asks again and again, a few
 * requests at a time, until everything is made or something goes wrong.
 */
import type { EpisodeProgress } from "../contract";

export type AdvanceOptions = {
  advance: (retryFailed: boolean) => Promise<EpisodeProgress>;
  onProgress: (progress: EpisodeProgress) => void;
  /** Try the failed parts again. */
  retryFailed?: boolean;
  signal?: AbortSignal;
  wait?: (ms: number) => Promise<void>;
  maxInFlight?: number;
};

export type AdvanceResult = {
  outcome: "finished" | "error" | "stopped";
  progress: EpisodeProgress | null;
  error?: unknown;
};

export function isFinished({ status, done, failed, total }: EpisodeProgress): boolean {
  return status === "ready" || status === "failed" || (total > 0 && done + failed >= total);
}

/** Requests overlap, so an answer can be older than the one before it. */
export function mergeProgress(before: EpisodeProgress | null, after: EpisodeProgress): EpisodeProgress {
  if (!before) return after;
  const older = isFinished(before) || after.done + after.failed < before.done + before.failed;
  const newest = older ? before : after;
  return { ...newest, readyLanguages: [...new Set([...before.readyLanguages, ...after.readyLanguages])] };
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function runAdvance({
  advance,
  onProgress,
  retryFailed = false,
  signal,
  wait = sleep,
  maxInFlight = 3,
}: AdvanceOptions): Promise<AdvanceResult> {
  let progress: EpisodeProgress | null = null;
  let failure: { error: unknown } | null = null;
  const helpers: Promise<void>[] = [];

  const over = () => signal?.aborted || failure !== null || (progress !== null && isFinished(progress));

  async function work(retry: boolean) {
    let idle = 0;
    while (!over()) {
      let answer: EpisodeProgress;
      try {
        answer = await advance(retry);
      } catch (error) {
        if (!signal?.aborted) failure ??= { error };
        return;
      }
      retry = false;
      if (signal?.aborted) return;

      const before: EpisodeProgress | null = progress;
      const next = mergeProgress(before, answer);
      progress = next;
      onProgress(next);
      if (over()) return;

      // Only one request writes the script. Once voices are being made, more can help.
      if (next.status === "voicing" && helpers.length === 0) {
        for (let i = 1; i < maxInFlight; i++) helpers.push(work(false));
      }
      const moved = !before || next.done !== before.done || next.failed !== before.failed || next.status !== before.status;
      idle = moved ? 0 : idle + 1;
      if (idle > 0) await wait(Math.min(1000 + idle * 500, 5000));
    }
  }

  await work(retryFailed);
  await Promise.all(helpers);
  return {
    outcome: signal?.aborted ? "stopped" : failure ? "error" : "finished",
    progress,
    ...(failure ? { error: (failure as { error: unknown }).error } : {}),
  };
}
