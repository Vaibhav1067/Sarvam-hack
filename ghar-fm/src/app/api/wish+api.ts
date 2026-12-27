/**
 * A video wish of at most 15 seconds, dubbed into the language of the one who gets it. Dubbing costs far more than anything
 * else here, so it is only for families, a few times a day, and the server measures the video itself.
 */
import { fromBase64 } from "../../lib/bytes";
import { DAY, gender, lang, pace, route, words } from "../../server/door";
import { lookAtDub, startDub } from "../../server/dub";
import { Refused } from "../../server/sarvam";
import { detectVideo, videoDurationMs } from "../../server/video";

const LONGEST_MS = 16_000, FOR_A_FAMILY = 2, FOR_ALL = 8;

export const POST = route(async (body) => {
  if (process.env.VIDEO_WISHES?.trim() === "off") throw new Refused("Video wishes are resting for now.", 503);
  if (body.ticket) return lookAtDub(words(body.ticket, 200), body.family);

  const video = Uint8Array.from(fromBase64(words(body.video, 4_200_000))), kind = detectVideo(video), long = videoDurationMs(video);
  if (!kind || long === null) throw new Refused("We could not open that video. Try recording a new one.", 415);
  if (long > LONGEST_MS) throw new Refused("A video wish can be 15 seconds long.", 413);
  const to = lang(body.to);
  pace(`wish/${body.family}`, FOR_A_FAMILY, DAY, "That was enough video wishes for today. Try again tomorrow.");
  pace("wishes", FOR_ALL, DAY, "All of today's video wishes are used up. Try again tomorrow.");
  return { ticket: await startDub(video, kind.contentType, to, gender(body.gender), body.family) };
}, { most: 4_300_000 });
