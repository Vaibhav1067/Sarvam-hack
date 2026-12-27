/** A few short texts from the family, such as the title of a show, in the language of the person who reads them. */
import { lang, route, words } from "../../server/door";
import { Refused, translate } from "../../server/sarvam";

export const POST = route(async (body) => {
  const to = lang(body.lang);
  if (!Array.isArray(body.texts) || !body.texts.length || body.texts.length > 12) throw new Refused("The app sent something odd.", 400);
  return { texts: await Promise.all(body.texts.map((text) => translate(words(text, 500), "en-IN", to))) };
}, { guests: true, most: 20_000 });
