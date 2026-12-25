import type { Language, NewMember } from "@/lib/contract";
import { toneWav } from "../../scripts/offline/tone";
import { createFamily, joinFamily, person } from "../helpers/api";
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
