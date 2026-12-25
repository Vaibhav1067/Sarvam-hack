import { AddMemberRequest } from "@/lib/contract";
import { familyResponse, insertMember } from "@/lib/db/families";
import { ApiProblem, readJson, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { phoneConsent, ...member } = await readJson(request, AddMemberRequest);
  if (phoneConsent && !member.phone) {
    throw new ApiProblem("invalid_request", "Please add their phone number, so that they can be called.");
  }
  await limit("memberAddByFamily", me.family_id);
  await insertMember(me.family_id, member, phoneConsent);
  return Response.json(await familyResponse(me), { status: 201 });
});
