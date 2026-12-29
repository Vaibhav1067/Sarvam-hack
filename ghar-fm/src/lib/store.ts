/** Everything the app remembers. What belongs to the family is stored locked; the rest stays on this phone. */
import { getRandomBytes } from "expo-crypto";
import { useSyncExternalStore } from "react";
import { ask, type Letter } from "./ask";
import * as bank from "./bank";
import { toBase64 } from "./bytes";
import { clearClips } from "./clip";
import { SAMPLE_ITEMS, SAMPLE_SHOW, type FaceId, type Feeling, type Item, type Show, type Voiced } from "./family";
import { keep } from "./keep";
import { SAMPLE_GUEST, type Guest } from "./guest";
import type { Gender, Lang } from "./languages";
import type { SkinId } from "../tape/skins";
import { deviceLang, speakTo } from "./words";
import { newCode, newId, openFamily, readCode, type Family } from "./vault";

const random = (count: number) => getRandomBytes(count);

export type Me = { id: string; name: string; lang: Lang; gender: Gender; face: FaceId; times: string[]; joined: boolean; /** Looking around in the sample family. Nothing is saved or sent. */ demo?: boolean; /** The player they chose. The pink one without it. */ player?: SkinId; /** The family whose key they have copied for Cowork. */ cowork?: string };
/** A voice note as it is locked. */
export type Note = {
  by: string; name: string; face?: FaceId; gender: Gender; listens: Lang; audio: string; type: string; secs: number;
  text: string; spoken: string | null; en: string; ask?: string; prompt?: string;
  /** What Sarvam Prism heard in it. */ feeling?: Feeling;
  /** Set when this is an old letter that was read aloud: who wrote it. */ letter?: string;
};
export type Kept<T> = T & { id: string; made: string };
/** Somebody the family added by hand, so that Call can open the dialler. */
export type Relative = { name: string; phone: string };
/** "I'm free now", as the rest of the family sees it. */
export type Presence = { by: string; until: number; name: string; face?: FaceId; times: string[]; lang?: Lang; gender?: Gender };
/** Someone who can sign in to a family. */
export type Member = Pick<Presence, "by" | "name" | "face" | "lang" | "gender"> & { times?: string[] };
/** A show as it is locked. The recordings are not stored twice: items point at the notes. */
type StoredShow = Omit<Show, "items" | "id"> & { items: ({ note: string } | { sample: string })[] };

type State = {
  ready: boolean; me: Me; family: Family | null; free: number;
  notes: Kept<Note>[]; relatives: Kept<Relative>[]; presence: Kept<Presence>[]; shows: Show[]; bonus: string | null;
};
let state: State = {
  ready: false, family: null, free: 0, notes: [], relatives: [], presence: [], shows: [], bonus: null,
  me: { id: "", name: "", lang: "en-IN", gender: "female", face: "meera", times: ["Evenings", "Weekends"], joined: false },
};
const nobody = state.me;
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
  if (!me) mine = { ...mine, lang: deviceLang() };
  await speakTo(mine.lang);
  const known = code && readCode(code);
  set({ me: mine, family: known ? openFamily(known) : null, ready: true });
  void refresh();
}
export function setMe(change: Partial<Me>) {
  set({ me: { ...state.me, ...change } });
  if (change.lang) void speakTo(change.lang);
  void keep.write("me", JSON.stringify(state.me)).catch(() => {});
}

/** The family this phone belongs to. Makes one the first time something needs it. */
let starting: Promise<Family> | null = null;
export function ensureFamily(signingUp = false): Promise<Family> {
  if (state.me.demo && !signingUp) return Promise.reject(new Error("This is only a demo. Sign up to do this with your own family."));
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
/** What lets this phone ask the server: its family, or nothing in the demo. Nothing from the demo is stored. */
export const pass = (): Promise<Family | null> => (state.me.demo ? Promise.resolve(null) : ensureFamily());
async function openTyped(typed: string): Promise<Family> {
  const code = readCode(typed);
  if (!code) throw new Error("A family code has 20 letters and numbers.");
  const family = openFamily(code);
  if (!(await bank.isFamily(family))) throw new Error("We don't know that code. Check it with your family.");
  return family;
}
export async function joinFamily(typed: string): Promise<void> {
  const family = await openTyped(typed);
  await keep.write("family", family.code);
  set({ family, notes: [], relatives: [], presence: [], shows: [] });
  await refresh();
}
/** Everyone who has signed up in a family, without joining it yet. */
export async function peopleOf(typed: string): Promise<Member[]> {
  const family = await openTyped(typed);
  const [members, notes] = await Promise.all([bank.list<Relative | Presence>(family, "member"), bank.list<Note>(family, "note")]);
  const people = new Map<string, Member>();
  for (const m of members) if ("until" in m && !people.has(m.by)) people.set(m.by, m);
  for (const n of notes) if (!people.has(n.by)) people.set(n.by, { by: n.by, name: n.name, face: n.face, lang: n.listens, gender: n.gender });
  return [...people.values()];
}
export async function signIn(typed: string, { by, name, face, lang, gender, times }: Member) {
  await joinFamily(typed);
  setMe({ id: by, name, face: face ?? nobody.face, lang: lang ?? nobody.lang, gender: gender ?? nobody.gender, times: times ?? nobody.times, joined: true, demo: false });
}
/** Starts a family, or joins the one with this code, as a new person. */
export async function signUp(who: Pick<Me, "name" | "lang" | "gender" | "face">, code?: string) {
  // What was made in the demo stays in the demo.
  if (state.me.demo) set({ notes: [], shows: [], bonus: null });
  if (code) await joinFamily(code);
  else await ensureFamily(true);
  setMe({ ...who, joined: true, demo: false });
  // Lets the family see them, and lets them sign in elsewhere. Their first note does the same if this fails.
  try { await announce(0); await refresh(); } catch { /* offline */ }
}
export const startDemo = () => setMe({ name: "Meera", face: "meera", gender: "female", joined: true, demo: true });

export async function leaveFamily() {
  await keep.forget("family");
  // A new id, so that the next person to sign up here is not taken for this one.
  setMe({ ...nobody, lang: state.me.lang, id: newId(random), demo: false });
  set({ family: null, notes: [], relatives: [], presence: [], shows: [], free: 0, bonus: null });
  try { clearClips(); } catch { /* emptied the next time the app opens */ }
}

const FACES: FaceId[] = ["kavin", "rupa", "ravi", "dadi"];
/** The face they chose. Someone added by hand gets one that stays the same. */
const faceOf = (note: Note): FaceId => (note.by === state.me.id ? state.me.face : note.face ?? FACES[parseInt(note.by.slice(0, 2), 16) % FACES.length]!);
const toItem = (note: Kept<Note>): Item => ({
  id: note.id, name: note.name, face: faceOf(note), lang: note.listens, gender: note.gender, spoken: note.spoken, en: note.en,
  own: { text: note.text, secs: note.secs, src: note.audio, type: note.type }, me: note.by === state.me.id, feeling: note.feeling, letter: note.letter,
});

/** Fetches and unlocks everything a family has. */
async function open(family: Family) {
  const [notes, members, stored] = await Promise.all([
    bank.list<Note>(family, "note"), bank.list<Relative | Presence>(family, "member"), bank.list<StoredShow>(family, "show"),
  ]);
  const shows = stored.flatMap(({ items, made: _, ...show }) => {
    const found = items.map((item) => "note" in item
      ? notes.filter((note) => note.id === item.note).map(toItem)[0]
      : SAMPLE_ITEMS.find((sample) => sample.id === item.sample));
    return found.every((item) => !!item) ? [{ ...show, items: found as Item[] }] : [];
  });
  return { notes, members, shows };
}
/** Fetches and unlocks what the family has. Quietly keeps what we had when there is no connection. */
export async function refresh() {
  const family = state.family;
  if (!family) return;
  try {
    const { notes, members, shows } = await open(family);
    if (state.family !== family) return;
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

/** Somebody else on this phone for a moment: the person a link was made for. Null is the demo. */
export type As = { family: Family | null; me: Pick<Me, "id" | "name" | "face" | "gender" | "lang"> };
/** Speaks a show in one language, unless that has been done before. */
const voicing = new Map<string, Promise<Voiced>>();
export function voicedFor(show: Show, lang: Lang, as?: As): Promise<Voiced> {
  const ready = show.voiced[lang];
  if (ready) return Promise.resolve(ready);
  const id = `${show.id}/${lang}`;
  let work = voicing.get(id);
  if (!work) {
    work = (async () => {
      const family = as ? as.family : await pass();
      const speak = async (text: string, who: "host" | Gender) => {
        const { audio, secs, text: words } = await ask.speak(family, { text, from: "en-IN", lang, who, gender: who === "host" ? undefined : who });
        return { text: words, secs, src: audio, type: "audio/mpeg" };
      };
      const [host, items] = await Promise.all([
        Promise.all(show.script.map((line) => speak(line, "host"))),
        // Someone who already speaks the listener's language is never replaced by a ready-made voice.
        Promise.all(show.items.map((item) => (item.spoken === lang ? item.own : (item.sample && SAMPLE_SHOW.voiced[lang]?.items[SAMPLE_ITEMS.findIndex(({ id }) => id === item.id)]) || speak(item.en, item.gender)))),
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
export async function sendNote(recording: Recording, onStep: (step: SendStep, note?: Note, stored?: string) => void, as?: As): Promise<Kept<Note>> {
  onStep("hearing");
  const family = as ? as.family : await pass(), me = as?.me ?? state.me;
  const audio = toBase64(recording.bytes);
  const heard = await ask.hear(family, { audio, type: recording.type, to: ["en-IN"], gender: me.gender });
  const note: Note = {
    by: me.id, name: me.name.trim() || "Someone", face: me.face, gender: me.gender, listens: me.lang, audio, type: recording.type, secs: recording.secs,
    text: heard.text, spoken: heard.lang, en: heard.said["en-IN"] ?? heard.text, ask: recording.ask, prompt: recording.prompt, feeling: heard.feeling,
  };
  onStep("locking", note);
  const { id, body } = family ? await bank.put(family, "note", note, random) : { id: newId(random), body: undefined };
  const kept = { ...note, id, made: new Date().toISOString() };
  // A note for another family has no place in what this phone remembers.
  if (family ? family.id === state.family?.id : state.me.demo) set({ notes: [kept, ...state.notes] });
  onStep("saved", note, body);
  return kept;
}

/** Puts an old letter in the next show, read aloud. It is locked and stored like any other note. */
export async function addLetter(letter: Letter, from: string): Promise<Kept<Note>> {
  const family = await pass(), { me } = state;
  const note: Note = {
    by: me.id, name: me.name.trim() || "Someone", face: me.face, gender: me.gender, listens: me.lang, audio: letter.audio, type: "audio/mpeg", secs: letter.secs,
    text: letter.text, spoken: letter.lang, en: letter.en, letter: from.trim().slice(0, 24) || "the family",
  };
  const id = family ? (await bank.put(family, "note", note, random)).id : newId(random);
  const kept = { ...note, id, made: new Date().toISOString() };
  set({ notes: [kept, ...state.notes] });
  return kept;
}
/** People whose newest note sounded as if they need somebody. Three days later it is old news. */
export const needsCall = (notes: Kept<Note>[], me: string, now: number) =>
  notes.filter((note, i) => note.by !== me && !note.letter && notes.findIndex((other) => other.by === note.by && !other.letter) === i && note.feeling?.worried && now - Date.parse(note.made) < 3 * 864e5);

const WEEK = 7 * 24 * 60 * 60 * 1000;
export type ShowStep = "writing" | "speaking" | "locking";
/** The newest note of each person this week, with the sample family joining in until someone real does. */
export async function makeShow(onStep: (step: ShowStep) => void): Promise<Show> {
  const family = await pass(), { me } = state;
  await refresh();
  const newest = new Map<string, Kept<Note>>();
  // Everyone's newest note, and the newest old letter that each has added.
  for (const note of state.notes) { const id = `${note.by}/${!!note.letter}`; if (Date.now() - Date.parse(note.made) < WEEK && !newest.has(id)) newest.set(id, note); }
  const real = [...newest.values()].slice(0, 6).map(toItem);
  // In the demo the rest of the sample family stays on the show, whoever sent something new.
  const others = SAMPLE_ITEMS.filter((item) => !real.some(({ name }) => name === item.name));
  const items = me.demo ? [...others.slice(0, 2), ...real, ...others.slice(2)] : real.some((item) => !item.me) ? real.reverse() : [...SAMPLE_ITEMS.slice(0, 2), ...real, SAMPLE_ITEMS[2]!];
  onStep("writing");
  const script = await ask.host(family, items.map((item) => ({ name: item.name, text: item.letter ? `Here is an old letter from ${item.letter}, read aloud: ${item.en}` : item.en, me: item.me, mood: item.feeling?.mood, worried: item.feeling?.worried })), state.bonus);
  const show: Show = {
    id: "", no: nextNumber(), date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    title: script.title, script: [script.intro, ...script.lines, script.outro], items, voiced: {},
    call: { name: script.call, reason: script.reason, question: script.opener },
  };
  onStep("speaking");
  show.id = newId(random);
  await voicedFor(show, me.lang);
  onStep("locking");
  if (family) {
    const { items: all, id: _, ...rest } = show;
    const stored: StoredShow = { ...rest, items: all.map((item) => (item.sample ? { sample: item.id } : { note: item.id })) };
    show.id = (await bank.put(family, "show", stored, random)).id;
  }
  set({ shows: [show, ...state.shows], bonus: null });
  return show;
}

export async function addRelative(relative: Relative) {
  const { id } = await bank.put(await ensureFamily(), "member", relative, random);
  set({ relatives: [{ ...relative, id, made: new Date().toISOString() }, ...state.relatives] });
}
/** Who a link is for. The same name gets the same person again, so a second link does not make a second Dadi. */
export async function guestFor({ name, lang, gender }: Pick<Guest, "name" | "lang" | "gender">): Promise<Guest> {
  const from = state.me.name.trim() || "Your family", fromFace = state.me.face, face: FaceId = gender === "female" ? "dadi" : "ravi", same = (who: { name: string }) => who.name.toLowerCase() === name.toLowerCase();
  if (state.me.demo) return { ...SAMPLE_GUEST, name, lang, gender, face, from, fromFace };
  const family = await ensureFamily(), { members, notes } = await open(family), known = members.find((m): m is Kept<Presence> => "until" in m && same(m)) ?? notes.find(same);
  const id = known?.by ?? newId(random);
  // The family sees them in its list from now on, before their first word.
  if (!known) await bank.put(family, "member", { by: id, until: 0, name, face, times: [], lang, gender } satisfies Presence, random);
  return { code: family.code, id, name, lang, gender, face, from, fromFace };
}
/** What waits for the person behind a link: a question somebody asked them, and the newest show. */
export async function homeOf(guest: Guest): Promise<{ as: As; asked: Kept<Note> | null; show: Show | null }> {
  const { code, id, name, face, gender, lang } = guest, me = { id, name, face, gender, lang };
  if (!code) return { as: { family: null, me }, asked: null, show: SAMPLE_SHOW };
  const family = openFamily(code), { notes, shows } = await open(family), since = Date.now() - 2 * WEEK;
  return { as: { family, me }, asked: notes.find((note) => note.by !== id && note.ask?.toLowerCase() === name.toLowerCase() && Date.parse(note.made) > since) ?? null, show: shows[0] ?? null };
}
const FREE_FOR = 30 * 60 * 1000;
/** Tells the family who I am and until when I am free. */
async function announce(until: number) {
  const family = await ensureFamily(), { me } = state, old = state.presence.filter((m) => m.by === me.id);
  await bank.put(family, "member", { by: me.id, until, name: me.name, face: me.face, times: me.times, lang: me.lang, gender: me.gender } satisfies Presence, random);
  for (const { id } of old) await bank.remove(family, id);
}
/** After changes in the profile. */
export async function updateMe() {
  if (!state.family || state.me.demo || !state.me.joined || !state.me.name.trim()) return;
  try { await announce(state.free > Date.now() ? state.free : 0); await refresh(); } catch { /* offline: the next change or note tells them */ }
}
/** Tells the family's phones, or takes it back. */
export async function setFree(on: boolean) {
  const until = on ? Date.now() + FREE_FOR : 0, before = state.free;
  set({ free: until });
  try {
    if (state.me.demo) return;
    await announce(until);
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
