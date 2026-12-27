/** A photo of an old letter in. Its words, the same in English, and a voice that reads it aloud out. */
import { fromBase64 } from "../../lib/bytes";
import { LANG_CODES, languageOf, type Lang } from "../../lib/languages";
import { gender, lang, route, words } from "../../server/door";
import { readLetter, shorten } from "../../server/letter";
import { Refused, speak, translate } from "../../server/sarvam";

/** The real type of a photo, read from its first bytes. A name can lie. */
function photoType(bytes: Uint8Array): string {
  const start = String.fromCharCode(...bytes.subarray(0, 12));
  if (start.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (start.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  throw new Refused("That kind of photo is not supported. Use a JPEG or a PNG.", 415);
}

export const POST = route(async (body) => {
  const photo = Uint8Array.from(fromBase64(words(body.photo, 2_000_000)));
  const text = shorten(await readLetter(photo, photoType(photo)));
  if (!/\p{L}/u.test(text)) throw new Refused("We could not find any words in that photo. Try one where the writing is clear.", 422);
  const from = languageOf(text, lang(body.reader)), en = await translate(text, from, "en-IN", undefined, true);
  // Bulbul reads it in its own language when the app has a voice for that, and in English when not.
  const own = LANG_CODES.includes(from as Lang), aloud = own ? text : en;
  return { text: aloud, lang: own ? from : "en-IN", written: from, en, ...(await speak(aloud, own ? (from as Lang) : "en-IN", gender(body.voice))) };
}, { guests: true });
