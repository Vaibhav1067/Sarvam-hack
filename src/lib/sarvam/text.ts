/** A sentence with its closing mark. "।" and "॥" end sentences in Hindi and Marathi. */
const SENTENCE = /[^.!?।॥\n]+[.!?।॥\n]*/gu;

/**
 * Splits text into parts no longer than the limit. Cuts at sentence ends, and only inside a
 * sentence, between words, when a single sentence is too long. Joining with spaces gives the
 * text back.
 */
export function splitText(text: string, limit: number): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= limit) return [clean];

  const pieces = (clean.match(SENTENCE) ?? [clean])
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((sentence) => (sentence.length <= limit ? [sentence] : sentence.split(" ")));

  const parts: string[] = [];
  let current = "";
  for (const piece of pieces) {
    const joined = current ? `${current} ${piece}` : piece;
    if (joined.length <= limit) {
      current = joined;
    } else {
      if (current) parts.push(current);
      current = piece;
    }
  }
  if (current) parts.push(current);
  return parts;
}
