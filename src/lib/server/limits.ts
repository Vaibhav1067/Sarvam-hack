import "server-only";
import { createHmac } from "node:crypto";
import { db, unwrap } from "../db/client";
import { requireEnv } from "../env";
import { ApiProblem } from "./http";

const HOUR = 60 * 60;
const DAY = 24 * HOUR;

/**
 * How often each thing may happen. Everything that costs credits has a limit for a person or
 * family here, and DAILY_CREDIT_LIMIT is the limit for the whole app.
 */
const LIMITS = {
  familyStartByAddress: { max: 5, seconds: DAY, message: "That is a lot of new families. Please try again tomorrow." },
  joinByAddress: { max: 10, seconds: HOUR, message: "Too many tries. Please wait an hour, then check the code." },
  memberAddByFamily: { max: 20, seconds: DAY, message: "That is a lot of new people for one day. Please try again tomorrow." },
  noteByMember: { max: 12, seconds: DAY, message: "You have recorded a lot today. Please come back tomorrow." },
  noteByFamily: { max: 40, seconds: DAY, message: "Your family has recorded a lot today. Please come back tomorrow." },
  letterByMember: { max: 5, seconds: DAY, message: "You have shared a lot of letters today. Please come back tomorrow." },
  letterByFamily: { max: 15, seconds: DAY, message: "Your family has shared a lot of letters today. Please come back tomorrow." },
  dictateByMember: { max: 30, seconds: DAY, message: "That is a lot of speaking for one day. Please type instead." },
  dictateByFamily: { max: 60, seconds: DAY, message: "Your family has done a lot of speaking today. Please type instead." },
  episodeByFamily: { max: 6, seconds: DAY, message: "Your family has made enough episodes for today. Please come back tomorrow." },
  retryByFamily: { max: 20, seconds: DAY, message: "That is enough tries for today. Please come back tomorrow." },
  wishByMember: { max: 2, seconds: DAY, message: "You have sent two video wishes today. Please come back tomorrow." },
  wishByFamily: { max: 4, seconds: DAY, message: "Your family has sent four video wishes today. Please come back tomorrow." },
  callByFamily: { max: 5, seconds: DAY, message: "Your family has made enough story calls for today." },
  storyByFamily: { max: 30, seconds: DAY, message: "That is a lot of questions for one day. Please come back tomorrow." },
  demoCallByAddress: { max: 5, seconds: DAY, message: "You have tried the demo call a few times. Please come back tomorrow." },
  demoCallByApp: { max: 100, seconds: DAY, message: "The demo call has been used a lot today. Please come back tomorrow." },
} as const;

/** Counts one use, and throws when this person or family has reached the limit. */
export async function limit(name: keyof typeof LIMITS, who: string): Promise<void> {
  const { max, seconds, message } = LIMITS[name];
  const isAllowed = unwrap(await db().rpc("hit_rate_limit", {
    p_key: `${name}:${who}`, p_window_seconds: seconds, p_limit: max,
  }));
  if (!isAllowed) throw new ApiProblem("rate_limited", message);
}

/** A keyed hash of the caller's address, so that we never store the address itself. */
export function addressOf(request: Request): string {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return createHmac("sha256", requireEnv("SESSION_SECRET")).update(address).digest("base64url").slice(0, 22);
}
