/** Something said instead of typed. Tidy words out, and the language they are in. */
import { recording, route } from "../../server/door";
import { dictate } from "../../server/dictate";
import { Refused } from "../../server/sarvam";

export const POST = route(async (body) => {
  const heard = await dictate(...recording(body));
  if (!heard.text) throw new Refused("We could not hear any words. Try again, a little closer to the phone.", 422);
  return heard;
}, { guests: true });
