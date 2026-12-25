import { randomUUID } from "node:crypto";
import { CreateWishFields, MAX_WISH_MS, type WishResponse, type WishesResponse } from "@/lib/contract";
import { listMembers } from "@/lib/db/families";
import { putAudio } from "@/lib/db/storage";
import { insertWish, listWishes } from "@/lib/db/wishes";
import { videoWishes } from "@/lib/sarvam/dub";
import { ApiProblem, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { dubTargets, sendToDub, wishesFor, wishFolder } from "@/lib/server/wishes";
import { detectVideo, videoDurationMs } from "@/lib/video/detect";

/** The video is stored and handed to Sarvam in this request. */
export const maxDuration = 60;

/** Vercel refuses bodies over 4.5 MB. 15 seconds recorded by our page is about 2 MB. */
const MAX_BYTES = 4_000_000;
const TOO_LONG = "Please keep it under 15 seconds.";

export const GET = route(async (request) => {
  const me = await requireMember(request);
  const wishes = await wishesFor(await listWishes(me.family_id), me.language);
  return Response.json({ enabled: videoWishes() === "ready", wishes } satisfies WishesResponse);
});

export const POST = route(async (request) => {
  const me = await requireMember(request);
  if (videoWishes() !== "ready") {
    throw new ApiProblem("unavailable", "Video wishes are switched off right now. Voice notes still work.");
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("video");
  if (!form || !(file instanceof Blob)) throw new ApiProblem("invalid_request", "The video is missing. Please record again.");
  if (file.size > MAX_BYTES) throw new ApiProblem("invalid_request", "That video is too large. Please record a shorter one.");
  const { durationMs } = CreateWishFields.parse({ durationMs: form.get("durationMs") });

  const video = new Uint8Array(await file.arrayBuffer());
  const type = detectVideo(video);
  if (!type) throw new ApiProblem("invalid_request", "That file is not a video we can use. Please record again.");
  const measured = videoDurationMs(video) ?? 0;
  if (measured > MAX_WISH_MS + 1_000) throw new ApiProblem("invalid_request", TOO_LONG);

  await limit("wishByMember", me.id);
  await limit("wishByFamily", me.family_id);

  const languages = dubTargets(me, await listMembers(me.family_id));
  const id = randomUUID();
  const path = `${wishFolder(me.family_id, id)}/original.${type.extension}`;
  // The video is safe in storage before anything that can fail.
  await putAudio(path, video, type.contentType);
  const stored = await insertWish({
    id, family_id: me.family_id, member_id: me.id, video_path: path, languages,
    duration_ms: Math.round(Math.max(durationMs, measured)),
    status: languages.length ? "uploaded" : "ready",
    claimed_at: languages.length ? new Date().toISOString() : null,
  });

  const done = languages.length ? await sendToDub(stored, me, video, type.contentType) : stored;
  const [wish] = await wishesFor([done], me.language);
  return Response.json({ wish: wish! } satisfies WishResponse, { status: 201 });
});
