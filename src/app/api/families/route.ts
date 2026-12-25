import { CreateFamilyRequest } from "@/lib/contract";
import { familyResponse, insertFamily, insertMember } from "@/lib/db/families";
import { readJson, route } from "@/lib/server/http";
import { addressOf, limit } from "@/lib/server/limits";
import { createSessionCookie } from "@/lib/session";

export const POST = route(async (request) => {
  const { familyName, member } = await readJson(request, CreateFamilyRequest);
  await limit("familyStartByAddress", addressOf(request));
  const family = await insertFamily(familyName);
  const me = await insertMember(family.id, member);
  return Response.json(await familyResponse(me), {
    status: 201,
    headers: { "set-cookie": createSessionCookie({ memberId: me.id, familyId: family.id }) },
  });
});
