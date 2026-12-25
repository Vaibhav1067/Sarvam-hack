import "server-only";
import { LANGUAGES, type EpisodeProgress, type Language } from "../contract";
import { listSegments, type EpisodeRow, type SegmentRow } from "../db/episodes";

export const LANGUAGE_NAMES: Record<Language, string> = {
  "hi-IN": "Hindi", "en-IN": "English", "ta-IN": "Tamil", "te-IN": "Telugu", "kn-IN": "Kannada",
  "mr-IN": "Marathi", "bn-IN": "Bengali", "gu-IN": "Gujarati", "pa-IN": "Punjabi",
  "ml-IN": "Malayalam", "od-IN": "Odia",
};

/** Longer than a request can live (maxDuration is 60), so its worker is surely gone. */
export const STALE_SECONDS = 90;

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
