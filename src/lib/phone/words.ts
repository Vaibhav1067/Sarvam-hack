/** Reading what came out of a call: did they agree, and which of their words are the story. */

/** Output variables are strings. Only a clear yes counts, and anything missing is a no. */
export const saidYes = (value: unknown): boolean =>
  value === true || (typeof value === "string" && ["true", "yes"].includes(value.trim().toLowerCase()));

/** Replies such as "yes" or "okay, bye" are shorter than this. */
const MIN_WORDS = 5;

const wordCount = (turn: string) => turn.split(/\s+/).length;

/** The family member's turns that tell something. If none is long, the longest one. */
export function storyTurns(turns: string[]): string[] {
  const spoken = turns.map((turn) => turn.trim()).filter(Boolean);
  const long = spoken.filter((turn) => wordCount(turn) >= MIN_WORDS);
  if (long.length > 0 || spoken.length === 0) return long;
  // Most words first, and most letters between equals.
  return spoken.toSorted((a, b) => wordCount(b) - wordCount(a) || b.length - a.length).slice(0, 1);
}
