/** How long each part of an episode lasts and how parts join. Pure, so it can be tested. */

const WORDS_PER_SECOND = 2.5;
const MIN_READING_S = 2.5;
const MAX_READING_S = 12;

/** How long a part without audio stays on screen. */
export function readingSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.min(MAX_READING_S, Math.max(MIN_READING_S, words / WORDS_PER_SECOND));
}
