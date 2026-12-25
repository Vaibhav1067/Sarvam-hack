import type { EpisodeResponse } from "@/lib/contract";
import { readEpisode } from "@/lib/episode/read";
import { readId, requireMember, route } from "@/lib/server/http";

export const GET = route(async (request, { id }) => {
  const me = await requireMember(request);
  const asked = new URL(request.url).searchParams.get("language");
  const episode = await readEpisode(me, readId(id, "episode"), asked);
  return Response.json({ episode } satisfies EpisodeResponse);
});
