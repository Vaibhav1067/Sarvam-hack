import type { DictateResponse } from "@/lib/contract";
import { dictate } from "@/lib/sarvam/dictate";
import { requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { readRecording } from "@/lib/server/recording";

export const maxDuration = 60;

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { audio, type, durationMs } = await readRecording(request);

  await limit("dictateByMember", me.id);
  await limit("dictateByFamily", me.family_id);

  const heard = await dictate({ audio, ...type, durationMs, familyId: me.family_id });
  return Response.json(heard satisfies DictateResponse);
});
