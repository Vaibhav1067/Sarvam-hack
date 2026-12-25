import { TalkRequest, type TalksResponse } from "@/lib/contract";
import { findMember } from "@/lib/db/families";
import { clearWorries } from "@/lib/db/notes";
import { isFamilyEpisode, recordTalk, talksThisWeek } from "@/lib/db/talks";
import { ApiProblem, notFound, readJson, requireMember, route } from "@/lib/server/http";

const count = async (familyId: string) =>
  Response.json({ thisWeek: await talksThisWeek(familyId) } satisfies TalksResponse);

export const GET = route(async (request) => count((await requireMember(request)).family_id));

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { memberId, episodeId } = await readJson(request, TalkRequest);
  if (memberId === me.id) throw new ApiProblem("invalid_request", "Please pick someone else in your family.");
  if (!(await findMember(memberId, me.family_id))) throw notFound("person");
  if (episodeId && !(await isFamilyEpisode(episodeId, me.family_id))) throw notFound("episode");
  await recordTalk(me.family_id, me.id, memberId, episodeId);
  await clearWorries(me.family_id, memberId);
  return count(me.family_id);
});
