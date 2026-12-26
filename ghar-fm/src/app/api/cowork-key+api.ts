/** Someone in the family asks for the key they give to Cowork. */
import { coworkKey } from "../../server/cowork";
import { route } from "../../server/door";

export const POST = route(async ({ family }) => ({ key: coworkKey(family) }));
