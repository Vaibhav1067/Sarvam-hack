"use client";

/** Runs the advance loop for one episode and reports how it is going. */
import { useCallback, useEffect, useRef, useState } from "react";
import { advanceEpisode, type ApiError } from "../api";
import type { EpisodeProgress, Language } from "../contract";
import { runAdvance } from "./advanceLoop";
import { asApiError } from "./useResource";

type Job = { round: number; retryFailed: boolean };

export function useAdvance(episodeId: string, language: Language | null) {
  const [job, setJob] = useState<Job | null>(null);
  const [progress, setProgress] = useState<EpisodeProgress | null>(null);
  const [ended, setEnded] = useState<{ round: number; error: ApiError | null } | null>(null);
  // How many runs have reached the end, so the episode can be fetched again.
  const [finished, setFinished] = useState(0);
  const listener = useRef(language);

  useEffect(() => {
    listener.current = language;
  }, [language]);

  useEffect(() => {
    if (!job) return;
    const stop = new AbortController();
    runAdvance({
      retryFailed: job.retryFailed,
      signal: stop.signal,
      onProgress: setProgress,
      advance: async (retryFailed) => {
        const request = { language: listener.current!, ...(retryFailed ? { retryFailed } : {}) };
        return (await advanceEpisode(episodeId, request, stop.signal)).progress;
      },
    }).then(({ outcome, error }) => {
      if (outcome === "stopped") return;
      setEnded({ round: job.round, error: outcome === "error" ? asApiError(error) : null });
      if (outcome === "finished") setFinished((n) => n + 1);
    });
    return () => stop.abort();
  }, [job, episodeId]);

  /** Starts, or starts again after an error or to retry failed parts. */
  const run = useCallback((retryFailed = false) => {
    setProgress(null);
    setJob((last) => ({ round: (last?.round ?? 0) + 1, retryFailed }));
  }, []);

  const running = job !== null && ended?.round !== job.round;
  const error = job !== null && ended?.round === job.round ? ended.error : null;

  // A dropped network is the one failure that mends itself.
  useEffect(() => {
    if (error?.code !== "offline") return;
    const resume = () => run();
    window.addEventListener("online", resume);
    return () => window.removeEventListener("online", resume);
  }, [error, run]);

  return { progress, running, error, finished, run };
}
