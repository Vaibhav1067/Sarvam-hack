import { PlaceCallRequest, type CallResponse, type CallsResponse } from "@/lib/contract";
import { listCalls, toCall } from "@/lib/db/calls";
import { familyAlerts } from "@/lib/phone/alerts";
import { phoneSettings } from "@/lib/phone/config";
import { startStoryCall } from "@/lib/phone/place";
import { readJson, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";

export const maxDuration = 60;

export const GET = route(async (request) => {
  const me = await requireMember(request);
  const [calls, alerts] = await Promise.all([listCalls(me.family_id), familyAlerts(me.family_id)]);
  return Response.json({ enabled: phoneSettings() !== null, calls: calls.map(toCall), alerts } satisfies CallsResponse);
});

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { memberId, question } = await readJson(request, PlaceCallRequest);
  await limit("callByFamily", me.family_id);
  const call = await startStoryCall(me, memberId, question);
  return Response.json({ call: toCall(call) } satisfies CallResponse, { status: 201 });
});
