import { POST as advanceRoute } from "@/app/api/episodes/[id]/advance/route";
import { GET as readRoute } from "@/app/api/episodes/[id]/route";
import { POST as createRoute } from "@/app/api/episodes/route";
import { DELETE as removeRoute } from "@/app/api/notes/[id]/route";
import { EpisodeProgressResponse, EpisodeResponse, type Language, type NewMember } from "@/lib/contract";
import { toneWav } from "../../scripts/offline/tone";
import { call, createFamily, joinFamily, person } from "../helpers/api";
import type { World } from "../helpers/world";

export const WORDS: Partial<Record<Language, { transcript: string; english: string }>> = {
  "hi-IN": { transcript: "आज मैंने आम का अचार डाला है।", english: "I made mango pickle today." },
  "ta-IN": { transcript: "இன்று நான் சாம்பார் செய்தேன்.", english: "I made sambar today." },
  "en-IN": { transcript: "My exams are over.", english: "My exams are over." },
};

export type Person = { id: string; familyId: string; cookie: string; inviteCode: string; language: Language };

export async function startFamily(change: Partial<NewMember> = {}, familyName = "Rao"): Promise<Person> {
  const { cookie, data } = await createFamily(familyName, person({ phone: "9876543210", ...change }));
  return { id: data.me.id, familyId: data.family.id, cookie, inviteCode: data.family.inviteCode, language: data.me.language };
}

export async function join(family: Person, change: Partial<NewMember>): Promise<Person> {
  const { cookie, data } = await joinFamily(family.inviteCode, person(change));
  return { ...family, id: data.me.id, cookie, language: data.me.language };
}

/** Dadi speaks Hindi and has a phone. Ravi, the son, speaks Tamil. */
export async function twoSpeakers() {
  const dadi = await startFamily();
  const appa = await join(dadi, { name: "Ravi", relation: "Appa", language: "ta-IN", voiceGender: "male" });
  return { dadi, appa };
}

type NoteChange = {
  status?: string; language?: string; transcript?: string; english?: string | null;
  durationMs?: number; minutesAgo?: number; phone?: boolean;
};

/** A note as POST /api/notes leaves it, without paying for it in every test. */
export async function addNote(world: World, speaker: Person, change: NoteChange = {}): Promise<string> {
  const words = WORDS[(change.language ?? speaker.language) as Language] ?? WORDS["en-IN"]!;
  const id = crypto.randomUUID();
  const path = change.phone ? null : `notes/${speaker.familyId}/${id}.wav`;
  if (path) world.supabase.files.set(`ghar-audio/${path}`, { bytes: new Uint8Array(toneWav(1, 200)), contentType: "audio/wav" });
  await world.db.query(
    `insert into notes (id, family_id, member_id, source, audio_path, duration_ms, transcript, transcript_en,
       language_code, status, created_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now() - make_interval(mins => $11))`,
    [id, speaker.familyId, speaker.id, change.phone ? "phone" : "recording", path, change.durationMs ?? 12_000,
      change.transcript ?? words.transcript, change.english === undefined ? words.english : change.english,
      change.language ?? speaker.language, change.status ?? "ready", change.minutesAgo ?? 1],
  );
  return id;
}

export const rows = async <T = Record<string, unknown>>(world: World, sql: string, params: unknown[] = []) =>
  (await world.db.query<T>(sql, params)).rows;

export const advance = (who: Person, episodeId: string, body: unknown = { language: who.language }) =>
  call(advanceRoute, { cookie: who.cookie, body }, { id: episodeId });

export const progressOf = async (response: Response) => {
  if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
  return EpisodeProgressResponse.parse(await response.json()).progress;
};

/** A family with one note from each speaker, and an episode that has not been advanced yet. */
export async function newEpisode(world: World) {
  const { dadi, appa } = await twoSpeakers();
  const notes = [await addNote(world, dadi, { minutesAgo: 2 }), await addNote(world, appa)];
  const id = (await progressOf(await call(createRoute, { cookie: dadi.cookie, method: "POST" }))).id;
  return { dadi, appa, notes, id };
}

/** Advances until there is nothing left to do, as the app does. */
export async function finish(who: Person, episodeId: string, language: Language = who.language) {
  for (let i = 0; i < 100; i++) {
    const progress = await progressOf(await advance(who, episodeId, { language }));
    if (progress.status === "ready" || progress.status === "failed") return progress;
  }
  throw new Error("The episode never finished.");
}

export type StoredSegment = {
  language: string; position: number; kind: string; note_id: string | null; text: string; audio_path: string | null;
  status: string; attempts: number; error: string | null; source_text: string | null;
};
export const segmentsOf = (world: World, episodeId: string) => rows<StoredSegment>(
  world, "select * from episode_segments where episode_id = $1 order by language, position", [episodeId]);

export const callsTo = (world: World, path: string) => world.sarvam.calls.filter((c) => c.path === path);

export const read = (who: Person, episodeId: string, language?: string) => call(
  readRoute, { cookie: who.cookie, url: `https://ghar.test/api/episodes/x${language ? `?language=${language}` : ""}` }, { id: episodeId });

export const episodeOf = async (response: Response) => {
  if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
  return EpisodeResponse.parse(await response.json()).episode;
};

export const remove = (who: { cookie: string }, noteId: string) =>
  call(removeRoute, { cookie: who.cookie, method: "DELETE" }, { id: noteId });
