/** Our own server, which talks to Sarvam for us. The key never comes near the app. */
import type { Feeling } from "./family";
import type { Gender, Lang } from "./languages";
import type { Family } from "./vault";

/** Null while someone looks around in the demo: they have no family, so the server treats them as a guest. */
export type Pass = Family | null;

/** Told how long every answer took. The tour shows it, so that nobody has to take our word for it being live. */
export const answers: { tell: ((path: string, ms: number) => void) | null } = { tell: null };

async function post<T>(path: string, family: Pass, body: Record<string, unknown>): Promise<T> {
  const from = Date.now();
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
  answers.tell?.(path, Date.now() - from);
  return reply;
}

export type Heard = { text: string; lang: string | null; said: Partial<Record<Lang, string>>; feeling?: Feeling };
export type Letter = Spoken & { lang: string; written: string; en: string };
export type Wish = { state: "working" | "ready" | "failed"; url?: string };
/** What the connector gives to Cowork for one call. */
export type Plan = { event_title: string; minutes: number; say: string; say_in_english_letters: string; meaning: string };
export type Spoken = { text: string; sounds?: string; audio: string; secs: number };
export type Script = { title: string; intro: string; lines: string[]; outro: string; call: string; reason: string; opener: string };

export const ask = {
  hear: (family: Pass, note: { audio: string; type: string; to: Lang[]; gender: Gender }) => post<Heard>("hear", family, note),
  speak: (family: Pass, line: { text: string; from: string; lang: Lang; who: "host" | Gender; gender?: Gender; spell?: boolean }) =>
    post<Spoken>("speak", family, line),
  words: (family: Pass, texts: string[], lang: Lang) => post<{ texts: string[] }>("words", family, { texts, lang }),
  host: (family: Pass, notes: { name: string; text: string; me?: boolean; mood?: string; worried?: boolean }[], bonus: string | null) => post<Script>("host", family, { notes, bonus }),
  letter: (family: Pass, letter: { photo: string; reader: Lang; voice: Gender }) => post<Letter>("letter", family, letter),
  dictate: (family: Pass, said: { audio: string; type: string }) => post<{ text: string; lang: string | null }>("dictate", family, said),
  find: (family: Pass, question: string, texts: string[]) => post<{ scores: number[] }>("find", family, { question, texts }),
  wish: (family: Family, wish: { video: string; to: Lang; gender: Gender }) => post<{ ticket: string }>("wish", family, wish),
  wishState: (family: Family, ticket: string) => post<Wish>("wish", family, { ticket }),
  coworkTry: (family: Pass, call: { name: string; language: Lang; speaker_gender: Gender }) => post<Plan>("cowork-try", family, call),
  coworkKey: (family: Family) => post<{ key: string }>("cowork-key", family, {}),
};
