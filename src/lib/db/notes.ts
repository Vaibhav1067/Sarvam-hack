import "server-only";
import type { Note, NoteSource, NoteStatus } from "../contract";
import { db, unwrap } from "./client";

export type NoteRow = {
  id: string; family_id: string; member_id: string; source: NoteSource; audio_path: string | null;
  duration_ms: number; transcript: string | null; transcript_en: string | null; language_code: string | null;
  status: NoteStatus; error: string | null; created_at: string;
  /** Letters only: the photo, and the Document AI job that is reading it. */
  photo_path: string | null; job_id: string | null;
  needs_call: boolean;
  /** What the note is about, as numbers, for finding it again by meaning. */
  embedding: number[] | null;
};

export async function insertNote(
  row: Pick<NoteRow, "id" | "family_id" | "member_id" | "source" | "status"> & Partial<NoteRow>,
): Promise<NoteRow> {
  return unwrap(await db().from("notes").insert(row).select().single<NoteRow>());
}

export async function updateNote(id: string, change: Partial<NoteRow>): Promise<NoteRow> {
  return unwrap(await db().from("notes").update(change).eq("id", id).select().single<NoteRow>());
}

/** A note, only if it belongs to this family. */
export async function findNote(id: string, familyId: string): Promise<NoteRow | null> {
  return unwrap(await db().from("notes").select().eq("id", id).eq("family_id", familyId).maybeSingle<NoteRow>());
}

export async function listNotes(familyId: string, max = 100): Promise<NoteRow[]> {
  return unwrap(await db().from("notes").select().eq("family_id", familyId)
    .order("created_at", { ascending: false }).limit(max).returns<NoteRow[]>());
}

/** Ready notes of this family that share a word with an English question, best first. */
export async function searchNotes(familyId: string, question: string, max: number): Promise<NoteRow[]> {
  const rows = unwrap(await db().rpc("search_notes", { p_family: familyId, p_query: question, p_limit: max }));
  return rows as NoteRow[];
}

/** Which of these notes are already in an episode. */
export async function usedNoteIds(noteIds: string[]): Promise<Set<string>> {
  if (noteIds.length === 0) return new Set();
  const rows = unwrap(await db().from("episode_notes").select("note_id").in("note_id", noteIds)
    .returns<{ note_id: string }[]>());
  return new Set(rows.map((r) => r.note_id));
}

export const toNote = (row: NoteRow, used: Set<string>): Note => ({
  id: row.id,
  memberId: row.member_id,
  source: row.source,
  durationMs: row.duration_ms,
  status: row.status,
  error: row.error,
  transcript: row.transcript,
  transcriptEn: row.transcript_en,
  languageCode: row.language_code,
  isNew: !used.has(row.id),
  needsCall: row.needs_call,
  createdAt: new Date(row.created_at).toISOString(),
});

export async function familyNotes(familyId: string): Promise<Note[]> {
  const rows = await listNotes(familyId);
  const used = await usedNoteIds(rows.map((r) => r.id));
  return rows.map((row) => toNote(row, used));
}
