/** Text in, a ready-made voice out. Can translate on the way, and spell the sounds in English letters. */
import { gender, lang, route, spokenLang, words } from "../../server/door";
import { speak, spell, translate } from "../../server/sarvam";

export const POST = route(async (body) => {
  const to = lang(body.lang), from = body.from ? spokenLang(body.from) : to;
  const text = await translate(words(body.text, 800), from, to, gender(body.gender));
  const [voice, sounds] = await Promise.all([
    speak(text, to, body.who === "host" ? "host" : gender(body.who)),
    body.spell ? spell(text, to) : undefined,
  ]);
  return { text, sounds, ...voice };
}, { guests: true });
