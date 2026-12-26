/** The same check in front of every route: a known family, a sane size, and not too often. */
import { isFamily } from "../lib/bank";
import { LANG_CODES, type Lang } from "../lib/languages";
import { Refused } from "./sarvam";

const PER_MINUTE = 60;
const MAX_LETTERS = 2_000_000;
const known = new Map<string, number>();
const visits = new Map<string, { from: number; count: number }>();

export type Body = Record<string, unknown> & { family: string; token: string };

/** Counts one visit, and refuses when there were too many in this minute. */
export function pace(who: string, most: number) {
  const now = Date.now(), visit = visits.get(who);
  if (!visit || now - visit.from > 60_000) visits.set(who, { from: now, count: 1 });
  else if (++visit.count > most) throw new Refused("Slow down a little and try again in a minute.", 429);
}

async function enter(request: Request): Promise<Body> {
  const text = await request.text();
  if (text.length > MAX_LETTERS) throw new Refused("That recording is too long.", 413);
  let body: Body;
  try {
    body = JSON.parse(text) as Body;
  } catch {
    throw new Refused("The app sent something odd.", 400);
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
export const route = (work: (body: Body) => Promise<unknown>) => async (request: Request) => {
  try {
    return Response.json(await work(await enter(request)), { headers: { "cache-control": "no-store" } });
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
export const gender = (value: unknown) => (value === "male" ? "male" : "female") as "male" | "female";
