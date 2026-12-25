import type { WishResponse } from "@/lib/contract";
import { findWish } from "@/lib/db/wishes";
import { notFound, readId, requireMember, route } from "@/lib/server/http";
import { advanceWish, wishesFor } from "@/lib/server/wishes";

/** Finished videos are fetched in this request. */
export const maxDuration = 60;

export const POST = route(async (request, { id }) => {
  const me = await requireMember(request);
  const found = await findWish(readId(id, "video wish"), me.family_id);
  if (!found) throw notFound("video wish");
  const [wish] = await wishesFor([await advanceWish(found)], me.language);
  return Response.json({ wish: wish! } satisfies WishResponse);
});
