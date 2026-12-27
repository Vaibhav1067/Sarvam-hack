/** A voice note in, its words out, in the speaker's language and in the ones asked for, with what Prism heard in it. */
import { gender, lang, recording, route } from "../../server/door";
import { feelingOf } from "../../server/prism";
import { hear, Refused, translate } from "../../server/sarvam";

export const POST = route(async (body) => {
  const heard = await hear(...recording(body));
  if (!heard.text) throw new Refused("We could not hear any words. Try again, a little closer to the phone.", 422);
  const to = (Array.isArray(body.to) ? body.to : []).slice(0, 6).map(lang);
  const from = heard.lang ?? "en-IN";
  const said = Object.fromEntries(await Promise.all(to.map(async (code) => [code, await translate(heard.text, from, code, gender(body.gender))] as const)));
  return { text: heard.text, lang: heard.lang, said, feeling: said["en-IN"] ? await feelingOf(heard.text, said["en-IN"]) : undefined };
}, { guests: true });
