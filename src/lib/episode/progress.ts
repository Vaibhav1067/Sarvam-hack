import "server-only";
import { LANGUAGES, type EpisodeProgress } from "../contract";
import { listSegments, type EpisodeRow, type SegmentRow } from "../db/episodes";

/** A segment gets this many tries before it is left as text. */
export const MAX_ATTEMPTS = 2;

export const isFailedForGood = (segment: SegmentRow) =>
  segment.status === "failed" && segment.attempts >= MAX_ATTEMPTS;

export async function progressOf(
  episode: Pick<EpisodeRow, "id" | "status">, message: string,
): Promise<EpisodeProgress> {
  const segments = await listSegments(episode.id);
  const readyLanguages = LANGUAGES.filter((language) => {
    const own = segments.filter((s) => s.language === language);
    return own.length > 0 && own.every((s) => s.status === "ready" || isFailedForGood(s));
  });
  return {
    id: episode.id,
    status: episode.status,
    done: segments.filter((s) => s.status === "ready").length,
    total: segments.length,
    failed: segments.filter(isFailedForGood).length,
    readyLanguages,
    message,
  };
}
