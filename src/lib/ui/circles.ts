/**
 * Every voice is a circle in its own colour. The listener's language is always yellow, so
 * where yellow covers someone's colour, that person is being understood.
 */
import type { Language, Segment } from "../contract";

/**
 * Written out in full, because Tailwind reads class names from the source. Never yellow.
 * Green comes last: printed over any of the others it turns muddy.
 */
const COLOURS = ["bg-pink", "bg-orange", "bg-orchid", "bg-green"] as const;
export type VoiceColour = (typeof COLOURS)[number];

/** One colour per person, in the order they joined, so it is the same on every screen. */
export function memberColours(members: { id: string }[]): Map<string, VoiceColour> {
  return new Map(members.map(({ id }, i) => [id, COLOURS[i % COLOURS.length]!]));
}

/** One colour per person, in the order they are heard. For a show without a family, as in the demo. */
export function voiceColours(segments: Pick<Segment, "memberId">[]): Map<string, VoiceColour> {
  const colours = new Map<string, VoiceColour>();
  for (const { memberId } of segments) {
    if (memberId && !colours.has(memberId)) colours.set(memberId, COLOURS[colours.size % COLOURS.length]!);
  }
  return colours;
}

/**
 * host: only the listener's circle. real: the speaker has the stage. translated: the
 * listener's circle lies over the speaker's. same: they share a language, so both are one.
 */
export type Scene = "host" | "real" | "translated" | "same";

export function sceneOf(segment: Pick<Segment, "kind" | "audioLanguage">, listener: Language): Scene {
  if (segment.kind === "translated_voice") return "translated";
  if (segment.kind !== "original_voice") return "host";
  return segment.audioLanguage === listener ? "same" : "real";
}

/** language is null when their own voice is not in the show, as after a phone call. */
export type Speaker = { memberId: string; name: string; language: string | null };

/** Who is speaking, or who spoke last. */
export function speakerAt(segments: Segment[], index: number): Speaker | null {
  const heard = segments.slice(0, index + 1).reverse();
  const last = heard.find((segment) => segment.memberId !== null);
  if (!last?.memberId) return null;
  const own = heard.find((segment) => segment.memberId === last.memberId && segment.kind === "original_voice");
  return { memberId: last.memberId, name: last.speakerName, language: own?.audioLanguage ?? null };
}
