/** Our own server, which talks to Sarvam for us. The key never comes near the app. */
import type { Gender, Lang } from "./languages";
import type { Family } from "./vault";

/** Null while someone looks around in the demo: they have no family, so the server treats them as a guest. */
export type Pass = Family | null;

async function post<T>(path: string, family: Pass, body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...body, ...(family ? { family: family.id, token: family.token } : { guest: true }) }),
    });
  } catch {
    throw new Error("No connection. Check the internet and try again.");
  }
  const reply = (await response.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!response.ok || !reply) throw new Error(reply?.message ?? "Something went wrong. Please try again.");
  return reply;
}

export type Heard = { text: string; lang: string | null; said: Partial<Record<Lang, string>> };
export type Spoken = { text: string; sounds?: string; audio: string; secs: number };
export type Script = { title: string; intro: string; lines: string[]; outro: string; call: string; reason: string; opener: string };

export const ask = {
  hear: (family: Pass, note: { audio: string; type: string; to: Lang[]; gender: Gender }) => post<Heard>("hear", family, note),
  speak: (family: Pass, line: { text: string; from: Lang; lang: Lang; who: "host" | Gender; gender?: Gender; spell?: boolean }) =>
    post<Spoken>("speak", family, line),
  host: (family: Pass, notes: { name: string; text: string; me?: boolean }[], bonus: string | null) => post<Script>("host", family, { notes, bonus }),
  coworkKey: (family: Family) => post<{ key: string }>("cowork-key", family, {}),
};
