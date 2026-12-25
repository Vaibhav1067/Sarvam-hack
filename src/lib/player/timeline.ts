/** How long each part of an episode lasts and how parts join. Pure, so it can be tested. */
import type { Segment } from "../contract";

const WORDS_PER_SECOND = 2.5;
const MIN_READING_S = 2.5;
const MAX_READING_S = 12;
const FADE_OUT_S = 1.2;

/** How long a part without audio stays on screen. */
export function readingSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.min(MAX_READING_S, Math.max(MIN_READING_S, words / WORDS_PER_SECOND));
}

/** Which stretch of the decoded file to play, in seconds. */
export type ClipWindow = { offset: number; length: number; fadeOut: number };

export function clipWindow(segment: Segment, clipSeconds: number): ClipWindow {
  const offset = Math.min(segment.startMs / 1000, clipSeconds);
  const end = segment.endMs === null ? clipSeconds : Math.min(segment.endMs / 1000, clipSeconds);
  const length = Math.max(0, end - offset);
  // Only an excerpt of a real voice fades away, to hand over to its translation. A very
  // short clip fades for half its length at most, so it can still be heard.
  const excerpt = segment.kind === "original_voice" && segment.endMs !== null;
  return { offset, length, fadeOut: excerpt ? Math.min(FADE_OUT_S, length / 2) : 0 };
}
