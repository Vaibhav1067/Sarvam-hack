import { JoinFamilyRequest } from "@/lib/contract";
import { familyResponse, findFamilyByCode, insertMember } from "@/lib/db/families";
import { ApiProblem, readJson, route } from "@/lib/server/http";
import { addressOf, limit } from "@/lib/server/limits";
import { createSessionCookie } from "@/lib/session";

export const POST = route(async (request) => {
  const { inviteCode, member } = await readJson(request, JoinFamilyRequest);
  await limit("joinByAddress", addressOf(request));
  const family = await findFamilyByCode(inviteCode);
  if (!family) throw new ApiProblem("not_found", "That code does not match a family. Please check it and try again.");
  await limit("memberAddByFamily", family.id);
  const me = await insertMember(family.id, member);
  return Response.json(await familyResponse(me), {
    headers: { "set-cookie": createSessionCookie({ memberId: me.id, familyId: family.id }) },
  });
});
