import { QuestionRequest, type QuestionResponse } from "@/lib/contract";
import { findMember } from "@/lib/db/families";
import { suggestQuestion } from "@/lib/memory/question";
import { notFound, readJson, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";

export const maxDuration = 60;

export const POST = route(async (request) => {
  const me = await requireMember(request);
  const { memberId } = await readJson(request, QuestionRequest);
  const member = await findMember(memberId, me.family_id);
  if (!member) throw notFound("person");
  await limit("storyByFamily", me.family_id);
  return Response.json({ question: await suggestQuestion(member) } satisfies QuestionResponse);
});
