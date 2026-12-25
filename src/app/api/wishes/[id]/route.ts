import type { WishesResponse } from "@/lib/contract";
import { listWishes } from "@/lib/db/wishes";
import { videoWishes } from "@/lib/sarvam/dub";
import { readId, requireMember, route } from "@/lib/server/http";
import { removeWish, wishesFor } from "@/lib/server/wishes";

export const DELETE = route(async (request, { id }) => {
  const me = await requireMember(request);
  await removeWish(me, readId(id, "video wish"));
  const wishes = await wishesFor(await listWishes(me.family_id), me.language);
  return Response.json({ enabled: videoWishes() === "ready", wishes } satisfies WishesResponse);
});
