/** A voice note in, its words out, in the speaker's language and in the ones asked for. */
import { fromBase64 } from "../../lib/bytes";
import { gender, lang, route, words } from "../../server/door";
import { hear, Refused, translate } from "../../server/sarvam";

const TYPES = /^audio\/(webm|ogg|mp4|m4a|x-m4a|mpeg|mp3|wav|aac)(;.*)?$/;

export const POST = route(async (body) => {
  const type = String(body.type);
  if (!TYPES.test(type)) throw new Refused("That kind of recording is not supported.", 415);
  const audio = Uint8Array.from(fromBase64(words(body.audio, 2_000_000)));
  const heard = await hear(audio, type);
  if (!heard.text) throw new Refused("We could not hear any words. Try again, a little closer to the phone.", 422);
  const to = (Array.isArray(body.to) ? body.to : []).slice(0, 6).map(lang);
  const from = heard.lang ?? "en-IN";
  const said = await Promise.all(to.map(async (code) => [code, await translate(heard.text, from, code, gender(body.gender))] as const));
  return { text: heard.text, lang: heard.lang, said: Object.fromEntries(said) };
}, { guests: true });
