import { StoryRequest, type StoryResponse } from "@/lib/contract";
import { answerStory } from "@/lib/memory/answer";
import { readJson, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";

export const maxDuration = 60;

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { question } = await readJson(request, StoryRequest);
  await limit("storyByFamily", me.family_id);
  return Response.json((await answerStory(me, question)) satisfies StoryResponse);
});
