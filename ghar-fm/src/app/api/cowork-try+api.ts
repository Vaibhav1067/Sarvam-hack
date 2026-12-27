/** The same tool that Cowork calls, for somebody who wants to see its answer before they connect anything. */
import { toolNamed } from "../../server/cowork";
import { route } from "../../server/door";

export const POST = route(async ({ name, language, speaker_gender }) => toolNamed("plan_family_call")!.work({ name, language, speaker_gender }), { guests: true });
