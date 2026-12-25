import { PlaceCallRequest, type CallResponse } from "@/lib/contract";
import { toCall } from "@/lib/db/calls";
import { startStoryCall } from "@/lib/phone/place";
import { readJson, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";

export const maxDuration = 60;

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { memberId, question } = await readJson(request, PlaceCallRequest);
  await limit("callByFamily", me.family_id);
  const call = await startStoryCall(me, memberId, question);
  return Response.json({ call: toCall(call) } satisfies CallResponse, { status: 201 });
});
