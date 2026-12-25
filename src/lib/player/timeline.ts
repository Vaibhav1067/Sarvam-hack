/** How long each part of an episode lasts and how parts join. Pure, so it can be tested. */
import type { Segment } from "../contract";

const WORDS_PER_SECOND = 2.5;
const MIN_READING_S = 2.5;
const MAX_READING_S = 12;
const FADE_OUT_S = 1.2;
const OVERLAP_S = 0.5;
const PAUSE_S = 0.35;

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

/** A part with its length, as measured from its audio or estimated before that. */
export type TimedPart = { segment: Segment; seconds: number; hasAudio: boolean };

/**
 * The silence between two parts. Negative means they overlap: the translation comes in
 * while the real voice is still fading away.
 */
export function gapSeconds(current: TimedPart, next: TimedPart): number {
  const handover =
    current.segment.kind === "original_voice" &&
    current.segment.endMs !== null &&
    next.segment.kind === "translated_voice" &&
    current.hasAudio &&
    next.hasAudio;
  return handover ? -Math.min(OVERLAP_S, current.seconds / 2) : PAUSE_S;
}

function estimate(segment: Segment): TimedPart {
  const hasAudio = segment.audioUrl !== null;
  const seconds =
    hasAudio && segment.endMs !== null ? (segment.endMs - segment.startMs) / 1000 : readingSeconds(segment.text);
  return { segment, seconds, hasAudio };
}

const toMillisecond = (seconds: number) => Math.round(seconds * 1000) / 1000;

export type Timeline = { starts: number[]; total: number };

/** When each part begins. "measured" holds what is known so far, by position. */
export function buildTimeline(
  segments: Segment[],
  measured: ReadonlyMap<number, Omit<TimedPart, "segment">>,
): Timeline {
  const parts = segments.map((segment, index): TimedPart => {
    const known = measured.get(index);
    return known ? { segment, ...known } : estimate(segment);
  });
  const starts: number[] = [];
  let at = 0;
  let total = 0;
  parts.forEach((part, index) => {
    starts.push(at);
    total = toMillisecond(at + part.seconds);
    const next = parts[index + 1];
    if (next) at = toMillisecond(at + part.seconds + gapSeconds(part, next));
  });
  return { starts, total };
}
