/** Everything the app remembers. What belongs to the family is stored locked; the rest stays on this phone. */
import { getRandomBytes } from "expo-crypto";
import { useSyncExternalStore } from "react";
import { ask } from "./ask";
import * as bank from "./bank";
import { toBase64 } from "./bytes";
import { clearClips } from "./clip";
import { SAMPLE_ITEMS, SAMPLE_SHOW, type FaceId, type Item, type Show, type Voiced } from "./family";
import { keep } from "./keep";
import type { Gender, Lang } from "./languages";
import type { SkinId } from "../tape/skins";
import { newCode, newId, openFamily, readCode, type Family } from "./vault";

const random = (count: number) => getRandomBytes(count);

export type Me = { id: string; name: string; lang: Lang; gender: Gender; face: FaceId; times: string[]; joined: boolean; /** The player they chose. The pink one without it. */ player?: SkinId };
/** A voice note as it is locked. */
export type Note = {
  by: string; name: string; face?: FaceId; gender: Gender; listens: Lang; audio: string; type: string; secs: number;
  text: string; spoken: string | null; en: string; ask?: string; prompt?: string;
};
export type Kept<T> = T & { id: string; made: string };
/** Somebody the family added by hand, so that Call can open the dialler. */
export type Relative = { name: string; phone: string };
/** "I'm free now", as the rest of the family sees it. */
export type Presence = { by: string; until: number; name: string; face?: FaceId; times: string[] };
/** A show as it is locked. The recordings are not stored twice: items point at the notes. */
type StoredShow = Omit<Show, "items" | "id"> & { items: ({ note: string } | { sample: string })[] };

type State = {
  ready: boolean; me: Me; family: Family | null; free: number;
  notes: Kept<Note>[]; relatives: Kept<Relative>[]; presence: Kept<Presence>[]; shows: Show[]; bonus: string | null;
};
let state: State = {
  ready: false, family: null, free: 0, notes: [], relatives: [], presence: [], shows: [], bonus: null,
  me: { id: "", name: "Meera", lang: "en-IN", gender: "female", face: "meera", times: ["Evenings", "Weekends"], joined: false },
};
const watchers = new Set<() => void>();
export function set(change: Partial<State>) {
  state = { ...state, ...change };
  watchers.forEach((tell) => tell());
}
export const get = () => state;
export function useStore<T>(pick: (state: State) => T): T {
  return useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), () => pick(state), () => pick(state));
}

export async function wake() {
  if (state.ready) return;
  try { clearClips(); } catch { /* an old file that will not go is not worth stopping for */ }
  const [me, code] = await Promise.all([keep.read("me"), keep.read("family")]);
  let mine = state.me;
  try { if (me) mine = { ...mine, ...(JSON.parse(me) as Me) }; } catch { /* start again */ }
  if (!mine.id) mine = { ...mine, id: newId(random) };
  const known = code && readCode(code);
  set({ me: mine, family: known ? openFamily(known) : null, ready: true });
  void refresh();
}
export function setMe(change: Partial<Me>) {
  set({ me: { ...state.me, ...change } });
  void keep.write("me", JSON.stringify(state.me)).catch(() => {});
}

/** The family this phone belongs to. Makes one the first time something needs it. */
let starting: Promise<Family> | null = null;
export function ensureFamily(): Promise<Family> {
  if (state.family) return Promise.resolve(state.family);
  starting ??= (async () => {
    const family = openFamily(newCode(random));
    await bank.createFamily(family);
    await keep.write("family", family.code);
    set({ family });
    return family;
  })().finally(() => { starting = null; });
  return starting;
}
export async function joinFamily(typed: string): Promise<void> {
  const code = readCode(typed);
  if (!code) throw new Error("A family code has 20 letters and numbers.");
  const family = openFamily(code);
  if (!(await bank.isFamily(family))) throw new Error("We don't know that code. Check it with your family.");
  await keep.write("family", code);
  set({ family, notes: [], relatives: [], presence: [], shows: [] });
  await refresh();
}
export async function leaveFamily() {
  await keep.forget("family");
  setMe({ joined: false });
  set({ family: null, notes: [], relatives: [], presence: [], shows: [], free: 0, bonus: null });
  try { clearClips(); } catch { /* emptied the next time the app opens */ }
}

const FACES: FaceId[] = ["kavin", "rupa", "ravi", "dadi"];
/** The face they chose. Someone added by hand gets one that stays the same. */
const faceOf = (note: Note): FaceId => (note.by === state.me.id ? state.me.face : note.face ?? FACES[parseInt(note.by.slice(0, 2), 16) % FACES.length]!);
const toItem = (note: Kept<Note>): Item => ({
  id: note.id, name: note.name, face: faceOf(note), lang: note.listens, gender: note.gender, spoken: note.spoken, en: note.en,
  own: { text: note.text, secs: note.secs, src: note.audio, type: note.type }, me: note.by === state.me.id,
});

/** Fetches and unlocks what the family has. Quietly keeps what we had when there is no connection. */
export async function refresh() {
  const family = state.family;
  if (!family) return;
  try {
    const [notes, members, stored] = await Promise.all([
      bank.list<Note>(family, "note"), bank.list<Relative | Presence>(family, "member"), bank.list<StoredShow>(family, "show"),
    ]);
    if (state.family !== family) return;
    const shows = stored.flatMap(({ items, made: _, ...show }) => {
      const found = items.map((item) => "note" in item
        ? notes.filter((note) => note.id === item.note).map(toItem)[0]
        : SAMPLE_ITEMS.find((sample) => sample.id === item.sample));
      return found.every((item) => !!item) ? [{ ...show, items: found as Item[] }] : [];
    });
    const presence = members.filter((m): m is Kept<Presence> => "until" in m);
    set({
      notes, shows, relatives: members.filter((m): m is Kept<Relative> => "phone" in m),
      // Newest first, so the first of each person is the one that counts.
      presence: presence.filter((m, i) => presence.findIndex((other) => other.by === m.by) === i),
    });
  } catch { /* offline */ }
}

export const newestShow = (s: State = state): Show => s.shows[0] ?? SAMPLE_SHOW;
export const nextNumber = (s: State = state) => newestShow(s).no + 1;

/** Speaks a show in one language, unless that has been done before. */
const voicing = new Map<string, Promise<Voiced>>();
export function voicedFor(show: Show, lang: Lang): Promise<Voiced> {
  const ready = show.voiced[lang];
  if (ready) return Promise.resolve(ready);
  const id = `${show.id}/${lang}`;
  let work = voicing.get(id);
  if (!work) {
    work = (async () => {
      const family = await ensureFamily();
      const speak = async (text: string, who: "host" | Gender) => {
        const { audio, secs, text: words } = await ask.speak(family, { text, from: "en-IN", lang, who, gender: who === "host" ? undefined : who });
        return { text: words, secs, src: audio, type: "audio/mpeg" };
      };
      const [host, items] = await Promise.all([
        Promise.all(show.script.map((line) => speak(line, "host"))),
        // Someone who already speaks the listener's language is never replaced by a ready-made voice.
        Promise.all(show.items.map((item) => (item.spoken === lang ? item.own : speak(item.en, item.gender)))),
      ]);
      const voiced = { host, items };
      show.voiced[lang] = voiced;
      return voiced;
    })();
    voicing.set(id, work);
    work.catch(() => voicing.delete(id));
  }
  return work;
}

export type Recording = { bytes: Uint8Array; type: string; secs: number; ask?: string; prompt?: string };
export type SendStep = "hearing" | "locking" | "saved";
/** Writes the note down, locks it on this phone and stores it. */
export async function sendNote(recording: Recording, onStep: (step: SendStep, note?: Note, stored?: string) => void): Promise<Kept<Note>> {
  onStep("hearing");
  const family = await ensureFamily(), { me } = state;
  const audio = toBase64(recording.bytes);
  const heard = await ask.hear(family, { audio, type: recording.type, to: ["en-IN"], gender: me.gender });
  const note: Note = {
    by: me.id, name: me.name.trim() || "Someone", face: me.face, gender: me.gender, listens: me.lang, audio, type: recording.type, secs: recording.secs,
    text: heard.text, spoken: heard.lang, en: heard.said["en-IN"] ?? heard.text, ask: recording.ask, prompt: recording.prompt,
  };
  onStep("locking", note);
  const { id, body } = await bank.put(family, "note", note, random);
  const kept = { ...note, id, made: new Date().toISOString() };
  set({ notes: [kept, ...state.notes] });
  onStep("saved", note, body);
  return kept;
}

const WEEK = 7 * 24 * 60 * 60 * 1000;
export type ShowStep = "writing" | "speaking" | "locking";
/** The newest note of each person this week, with the sample family joining in until someone real does. */
export async function makeShow(onStep: (step: ShowStep) => void): Promise<Show> {
  const family = await ensureFamily(), { me } = state;
  await refresh();
  const newest = new Map<string, Kept<Note>>();
  for (const note of state.notes) if (Date.now() - Date.parse(note.made) < WEEK && !newest.has(note.by)) newest.set(note.by, note);
  const real = [...newest.values()].slice(0, 6).map(toItem);
  const items = real.some((item) => !item.me) ? real.reverse() : [...SAMPLE_ITEMS.slice(0, 2), ...real, SAMPLE_ITEMS[2]!];
  onStep("writing");
  const script = await ask.host(family, items.map((item) => ({ name: item.name, text: item.en, me: item.me })), state.bonus);
  const show: Show = {
    id: "", no: nextNumber(), date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    title: script.title, script: [script.intro, ...script.lines, script.outro], items, voiced: {},
    call: { name: script.call, reason: script.reason, question: script.opener },
  };
  onStep("speaking");
  show.id = newId(random);
  await voicedFor(show, me.lang);
  onStep("locking");
  const { items: all, id: _, ...rest } = show;
  const stored: StoredShow = { ...rest, items: all.map((item) => (item.sample ? { sample: item.id } : { note: item.id })) };
  show.id = (await bank.put(family, "show", stored, random)).id;
  set({ shows: [show, ...state.shows], bonus: null });
  return show;
}

export async function addRelative(relative: Relative) {
  const { id } = await bank.put(await ensureFamily(), "member", relative, random);
  set({ relatives: [{ ...relative, id, made: new Date().toISOString() }, ...state.relatives] });
}
const FREE_FOR = 30 * 60 * 1000;
/** Tells the family's phones, or takes it back. */
export async function setFree(on: boolean) {
  const until = on ? Date.now() + FREE_FOR : 0, before = state.free;
  set({ free: until });
  try {
    const family = await ensureFamily(), { me } = state, old = state.presence.filter((m) => m.by === me.id);
    await bank.put(family, "member", { by: me.id, until, name: me.name, face: me.face, times: me.times } satisfies Presence, random);
    for (const { id } of old) await bank.remove(family, id);
    await refresh();
  } catch (error) {
    set({ free: before });
    throw error;
  }
}
/** Deletes every note this phone sent, and the shows that used them. */
export async function deleteMine() {
  const family = state.family;
  if (!family) return 0;
  const mine = state.notes.filter((note) => note.by === state.me.id), ids = new Set(mine.map((note) => note.id));
  const shows = state.shows.filter((show) => show.items.some((item) => ids.has(item.id)));
  for (const { id } of [...shows, ...mine]) await bank.remove(family, id);
  await refresh();
  set({ notes: state.notes.filter((n) => !ids.has(n.id)), shows: state.shows.filter((s) => !shows.includes(s)) });
  return mine.length;
}
export const rawNote = () => (state.family ? bank.raw(state.family, "note") : Promise.resolve(null));
