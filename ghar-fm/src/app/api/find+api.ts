/** A question and what the family said, in English. How well each one answers it out. Nothing is kept. */
import { route, words } from "../../server/door";
import { closeness } from "../../server/meaning";

export const POST = route(async (body) => {
  const texts = (Array.isArray(body.texts) ? body.texts : []).slice(0, 40).map((text) => words(text, 500));
  return { scores: texts.length ? await closeness(words(body.question, 200), texts) : [] };
}, { guests: true });
