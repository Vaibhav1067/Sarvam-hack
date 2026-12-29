/** The same check in front of every route: a known family, a sane size, and not too often. */
import { isFamily } from "../lib/bank";
import { fromBase64 } from "../lib/bytes";
import { LANG_CODES, type Lang } from "../lib/languages";
import { Refused } from "./sarvam";

const PER_MINUTE = 60;
const MAX_LETTERS = 2_000_000;
const known = new Map<string, number>();
const visits = new Map<string, { from: number; count: number }>();

/** Someone who only looks around has no family. Each address, and all of them together, get a small share of the credits. A room full of people on one Wi-Fi is one address. */
const GUEST_PER_MINUTE = 40, GUESTS_PER_DAY = 1500;

export type Body = Record<string, unknown> & { family: string; token: string };
type Rules = { /** Open to the demo as well. */ guests?: boolean; /** The longest body, in letters. */ most?: number };

/** Counts one visit, and refuses when there were too many in this minute, or in the time given. */
export function pace(who: string, most: number, during = 60_000, message = "Slow down a little and try again in a minute.") {
  const now = Date.now(), visit = visits.get(who);
  if (!visit || now - visit.from > during) visits.set(who, { from: now, count: 1 });
  else if (++visit.count > most) throw new Refused(message, 429);
}
export const DAY = 86_400_000;

async function enter(request: Request, { guests, most = MAX_LETTERS }: Rules): Promise<Body> {
  const text = await request.text();
  if (text.length > most) throw new Refused("That file is too big.", 413);
  let body: Body;
  try {
    body = JSON.parse(text) as Body;
  } catch {
    throw new Refused("The app sent something odd.", 400);
  }
  if (!body || typeof body !== "object") throw new Refused("The app sent something odd.", 400);
  if (guests && body.guest === true) {
    const from = `guest/${request.headers.get("x-forwarded-for")?.split(",")[0]!.trim() || "someone"}`;
    pace(from, GUEST_PER_MINUTE);
    pace("guests", GUESTS_PER_DAY, DAY, "The demo has been busy today. Sign up to go on with your own family.");
    return { ...body, family: from, token: "" };
  }
  if (typeof body.family !== "string" || typeof body.token !== "string") throw new Refused("Join a family first.", 401);

  const now = Date.now();
  pace(body.family, PER_MINUTE);

  // Asked of Supabase once every ten minutes for each family. Only a hash would do, but this lives in memory alone.
  const pass = `${body.family}/${body.token}`;
  if ((known.get(pass) ?? 0) < now) {
    if (!(await isFamily({ id: body.family, token: body.token }))) throw new Refused("This phone is not in that family.", 403);
    known.set(pass, now + 600_000);
  }
  return body;
}

/** No route keeps, caches or logs what it is given. */
export const route = (work: (body: Body) => Promise<unknown>, rules: Rules = {}) => async (request: Request) => {
  try {
    return Response.json(await work(await enter(request, rules)), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof Refused) return Response.json({ message: error.message }, { status: error.status });
    console.error("route failed:", error instanceof Error ? error.name : "unknown");
    return Response.json({ message: "Something went wrong on our side. Please try again." }, { status: 500 });
  }
};

export function words(value: unknown, most: number): string {
  if (typeof value !== "string" || !value.trim()) throw new Refused("There were no words to work with.", 400);
  return value.trim().slice(0, most);
}
export function lang(value: unknown): Lang {
  if (!LANG_CODES.includes(value as Lang)) throw new Refused("That language is not ready yet.", 400);
  return value as Lang;
}
/** Any Indian language Sarvam can translate from, not only the ones the app speaks. */
export function spokenLang(value: unknown): string {
  if (typeof value !== "string" || !/^[a-z]{2,3}-IN$/.test(value)) throw new Refused("That language is not ready yet.", 400);
  return value;
}
const AUDIO = /^audio\/(webm|ogg|mp4|m4a|x-m4a|mpeg|mp3|wav|aac)(;.*)?$/;
/** The recording in a request, and its type. */
export function recording(body: Body): [Uint8Array<ArrayBuffer>, string] {
  const type = String(body.type);
  if (!AUDIO.test(type)) throw new Refused("That kind of recording is not supported.", 415);
  return [Uint8Array.from(fromBase64(words(body.audio, MAX_LETTERS))), type];
}
export const gender = (value: unknown) => (value === "male" ? "male" : "female") as "male" | "female";
