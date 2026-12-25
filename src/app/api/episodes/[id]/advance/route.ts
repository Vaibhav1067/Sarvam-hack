import { AdvanceEpisodeRequest, type EpisodeProgressResponse } from "@/lib/contract";
import { advanceEpisode } from "@/lib/episode/advance";
import { readId, readJson, requireMember, route } from "@/lib/server/http";

export const maxDuration = 60;

export const POST = route(async (request, { id }) => {
  const me = await requireMember(request);
  const episodeId = readId(id, "episode");
  const input = await readJson(request, AdvanceEpisodeRequest);
  const progress = await advanceEpisode(me, episodeId, input);
  return Response.json({ progress } satisfies EpisodeProgressResponse);
});
