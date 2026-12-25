import { CreateEpisodeRequest, type EpisodeProgressResponse } from "@/lib/contract";
import { createEpisode } from "@/lib/episode/create";
import { readJson, requireMember, route } from "@/lib/server/http";

export const maxDuration = 60;

export const POST = route(async (request) => {
  const me = await requireMember(request);
  // The body is optional: without chosen notes the server picks them.
  const isEmpty = !(await request.clone().text()).trim();
  const { noteIds } = isEmpty ? {} : await readJson(request, CreateEpisodeRequest);
  const { created, progress } = await createEpisode(me, noteIds);
  return Response.json({ progress } satisfies EpisodeProgressResponse, { status: created ? 201 : 200 });
});
